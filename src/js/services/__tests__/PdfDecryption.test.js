import { PdfProcessingService } from '../PdfProcessingService.js'

describe('PDF 解密功能', () => {
  let service

  beforeEach(() => {
    service = new PdfProcessingService()
  })

  afterEach(() => {
    service.cleanup()
  })

  describe('解密功能测试', () => {
    test('应该成功解密有效的加密 PDF 文件', async () => {
      // 先创建一个加密的 PDF 文件
      const originalBuffer = createMockPdfBuffer(1000)
      const password = 'testPassword123'
      
      const encryptedBuffer = await service.encryptPdf(originalBuffer, password)
      
      const progressUpdates = []
      const progressCallback = (progress) => {
        progressUpdates.push(progress)
      }

      const decryptedBuffer = await service.decryptPdf(encryptedBuffer, password, progressCallback)

      // 验证结果
      expect(decryptedBuffer).toBeInstanceOf(ArrayBuffer)
      expect(decryptedBuffer.byteLength).toBeGreaterThan(0)
      
      // 验证进度回调
      expect(progressUpdates).toContain(10)
      expect(progressUpdates).toContain(90)
      expect(progressUpdates).toContain(100)
    })

    test('应该拒绝空的 PDF 缓冲区', async () => {
      const emptyBuffer = new ArrayBuffer(0)
      const password = 'password123'

      await expect(service.decryptPdf(emptyBuffer, password))
        .rejects.toThrow('PDF 文件数据为空')
    })

    test('应该拒绝空密码', async () => {
      const encryptedBuffer = createMockEncryptedPdfBuffer(1000)
      const emptyPassword = ''

      await expect(service.decryptPdf(encryptedBuffer, emptyPassword))
        .rejects.toThrow('密码不能为空')
    })

    test('应该拒绝未加密的 PDF 文件', async () => {
      const pdfBuffer = createMockPdfBuffer(1000)
      const password = 'password123'

      await expect(service.decryptPdf(pdfBuffer, password))
        .rejects.toThrow('PDF 文件未加密')
    })

    test('错误密码应该抛出密码错误', async () => {
      const encryptedBuffer = createMockEncryptedPdfBuffer(1000)
      const wrongPassword = 'wrongPassword'

      await expect(service.decryptPdf(encryptedBuffer, wrongPassword))
        .rejects.toThrow('密码错误，请检查密码是否正确')
    })

    test('应该处理不同长度的密码', async () => {
      const originalBuffer = createMockPdfBuffer(1000)
      
      // 测试短密码
      const shortPassword = '123'
      const encrypted1 = await service.encryptPdf(originalBuffer, shortPassword)
      const decrypted1 = await service.decryptPdf(encrypted1, shortPassword)
      expect(decrypted1).toBeInstanceOf(ArrayBuffer)

      // 测试长密码
      const longPassword = 'a'.repeat(100)
      const encrypted2 = await service.encryptPdf(originalBuffer, longPassword)
      const decrypted2 = await service.decryptPdf(encrypted2, longPassword)
      expect(decrypted2).toBeInstanceOf(ArrayBuffer)
    })

    test('应该处理特殊字符密码', async () => {
      const originalBuffer = createMockPdfBuffer(1000)
      const specialPassword = '!@#$%^&*()_+-=[]{}|;:,.<>?'

      const encryptedBuffer = await service.encryptPdf(originalBuffer, specialPassword)
      const decryptedBuffer = await service.decryptPdf(encryptedBuffer, specialPassword)
      
      expect(decryptedBuffer).toBeInstanceOf(ArrayBuffer)
    })

    test('应该处理 Unicode 密码', async () => {
      const originalBuffer = createMockPdfBuffer(1000)
      const unicodePassword = '密码测试🔓'

      const encryptedBuffer = await service.encryptPdf(originalBuffer, unicodePassword)
      const decryptedBuffer = await service.decryptPdf(encryptedBuffer, unicodePassword)
      
      expect(decryptedBuffer).toBeInstanceOf(ArrayBuffer)
    })

    test('解密后的文件应该不再被检测为已加密', async () => {
      const originalBuffer = createMockPdfBuffer(1000)
      const password = 'testPassword'

      const encryptedBuffer = await service.encryptPdf(originalBuffer, password)
      const decryptedBuffer = await service.decryptPdf(encryptedBuffer, password)
      
      const info = await service.readPdfInfo(decryptedBuffer)
      expect(info.isEncrypted).toBe(false)
    })

    test('应该处理大文件解密', async () => {
      const largePdfBuffer = createMockPdfBuffer(5 * 1024 * 1024) // 5MB
      const password = 'password123'
      
      const encryptedBuffer = await service.encryptPdf(largePdfBuffer, password)
      
      const progressUpdates = []
      const progressCallback = (progress) => {
        progressUpdates.push(progress)
      }

      const decryptedBuffer = await service.decryptPdf(encryptedBuffer, password, progressCallback)

      expect(decryptedBuffer).toBeInstanceOf(ArrayBuffer)
      expect(progressUpdates.length).toBeGreaterThan(0)
    })

    test('解密过程中的错误应该被正确处理', async () => {
      const encryptedBuffer = createMockEncryptedPdfBuffer(1000)
      const password = 'password123'

      // 模拟解密过程中的错误
      const originalDecrypt = service.pdfcpu?.decrypt
      if (service.pdfcpu) {
        service.pdfcpu.decrypt = jest.fn().mockRejectedValue(new Error('模拟解密错误'))
      }

      await expect(service.decryptPdf(encryptedBuffer, password))
        .rejects.toThrow('PDF 解密失败')

      // 恢复原始方法
      if (service.pdfcpu && originalDecrypt) {
        service.pdfcpu.decrypt = originalDecrypt
      }
    })
  })

  describe('加密解密循环测试', () => {
    test('加密后解密应该能恢复原始内容', async () => {
      const originalBuffer = createMockPdfBuffer(1000)
      const password = 'roundTripTest123'

      // 加密
      const encryptedBuffer = await service.encryptPdf(originalBuffer, password)
      expect(encryptedBuffer.byteLength).toBeGreaterThan(originalBuffer.byteLength)

      // 解密
      const decryptedBuffer = await service.decryptPdf(encryptedBuffer, password)
      
      // 验证解密后的大小应该接近原始大小
      expect(Math.abs(decryptedBuffer.byteLength - originalBuffer.byteLength)).toBeLessThan(200)
    })

    test('多次加密解密循环应该保持一致性', async () => {
      const originalBuffer = createMockPdfBuffer(500)
      const password = 'cycleTest456'

      let currentBuffer = originalBuffer

      // 进行 3 次加密解密循环
      for (let i = 0; i < 3; i++) {
        const encrypted = await service.encryptPdf(currentBuffer, password)
        currentBuffer = await service.decryptPdf(encrypted, password)
      }

      // 最终结果应该仍然是有效的 PDF
      const info = await service.readPdfInfo(currentBuffer)
      expect(info.isValid).toBe(true)
      expect(info.isEncrypted).toBe(false)
    })
  })

  describe('解密参数验证', () => {
    test('应该验证加密 PDF 文件格式', async () => {
      const invalidBuffer = new ArrayBuffer(1000)
      const view = new Uint8Array(invalidBuffer)
      view.set([0x00, 0x00, 0x00, 0x00]) // 不是 PDF 签名
      
      const password = 'password123'

      await expect(service.decryptPdf(invalidBuffer, password))
        .rejects.toThrow('不是有效的 PDF 文件')
    })

    test('应该处理损坏的加密 PDF 文件', async () => {
      const corruptedBuffer = createMockEncryptedPdfBuffer(100)
      const view = new Uint8Array(corruptedBuffer)
      // 破坏 PDF 结构但保留加密标记
      view.fill(0, 10, 50)
      
      const password = 'password123'

      // 根据实际的 pdfcpu-wasm 行为，这可能会抛出不同的错误
      await expect(service.decryptPdf(corruptedBuffer, password))
        .rejects.toThrow()
    })
  })

  describe('性能测试', () => {
    test('解密操作应该在合理时间内完成', async () => {
      const originalBuffer = createMockPdfBuffer(1024 * 1024) // 1MB
      const password = 'password123'
      
      const encryptedBuffer = await service.encryptPdf(originalBuffer, password)
      
      const startTime = Date.now()
      await service.decryptPdf(encryptedBuffer, password)
      const endTime = Date.now()
      
      const duration = endTime - startTime
      expect(duration).toBeLessThan(8000) // 应该在 8 秒内完成
    })

    test('进度回调应该按预期频率调用', async () => {
      const originalBuffer = createMockPdfBuffer(1000)
      const password = 'password123'
      
      const encryptedBuffer = await service.encryptPdf(originalBuffer, password)
      
      const progressUpdates = []
      const progressCallback = (progress) => {
        progressUpdates.push(progress)
        expect(progress).toBeGreaterThanOrEqual(0)
        expect(progress).toBeLessThanOrEqual(100)
      }

      await service.decryptPdf(encryptedBuffer, password, progressCallback)

      expect(progressUpdates.length).toBeGreaterThanOrEqual(3) // 至少 10%, 90%, 100%
    })
  })

  describe('错误场景测试', () => {
    test('应该正确识别密码相关的错误', async () => {
      const encryptedBuffer = createMockEncryptedPdfBuffer(1000)
      
      // 测试各种可能的密码错误消息
      const passwordErrors = [
        'password incorrect',
        'wrong password',
        'invalid password',
        '密码错误',
        'authentication failed'
      ]

      for (const errorMsg of passwordErrors) {
        const originalDecrypt = service.pdfcpu?.decrypt
        if (service.pdfcpu) {
          service.pdfcpu.decrypt = jest.fn().mockRejectedValue(new Error(errorMsg))
        }

        await expect(service.decryptPdf(encryptedBuffer, 'wrongpassword'))
          .rejects.toThrow('密码错误，请检查密码是否正确')

        // 恢复原始方法
        if (service.pdfcpu && originalDecrypt) {
          service.pdfcpu.decrypt = originalDecrypt
        }
      }
    })

    test('应该处理网络或资源相关的错误', async () => {
      const encryptedBuffer = createMockEncryptedPdfBuffer(1000)
      const password = 'password123'

      const originalDecrypt = service.pdfcpu?.decrypt
      if (service.pdfcpu) {
        service.pdfcpu.decrypt = jest.fn().mockRejectedValue(new Error('Network error'))
      }

      await expect(service.decryptPdf(encryptedBuffer, password))
        .rejects.toThrow('PDF 解密失败: Network error')

      // 恢复原始方法
      if (service.pdfcpu && originalDecrypt) {
        service.pdfcpu.decrypt = originalDecrypt
      }
    })
  })
})

// 辅助函数：创建模拟的 PDF 缓冲区
function createMockPdfBuffer(size) {
  const buffer = new ArrayBuffer(size)
  const view = new Uint8Array(buffer)
  
  // 添加 PDF 文件头
  view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
  
  // 填充一些模拟内容
  for (let i = 8; i < size; i++) {
    view[i] = Math.floor(Math.random() * 256)
  }
  
  return buffer
}

// 辅助函数：创建模拟的已加密 PDF 缓冲区
function createMockEncryptedPdfBuffer(size) {
  const buffer = createMockPdfBuffer(size)
  const view = new Uint8Array(buffer)
  
  // 添加加密标记（模拟）
  if (size >= 3) {
    view.set([0x45, 0x4E, 0x43], size - 3) // "ENC" 标记
  }
  
  return buffer
}