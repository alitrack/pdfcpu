import { PdfProcessingService } from '../PdfProcessingService.js'

describe('PDF 加密功能', () => {
  let service

  beforeEach(() => {
    service = new PdfProcessingService()
  })

  afterEach(() => {
    service.cleanup()
  })

  describe('加密功能测试', () => {
    test('应该成功加密有效的 PDF 文件', async () => {
      // 创建模拟的 PDF 文件
      const pdfBuffer = createMockPdfBuffer(1000)
      const password = 'securePassword123'
      const progressUpdates = []
      
      const progressCallback = (progress) => {
        progressUpdates.push(progress)
      }

      const result = await service.encryptPdf(pdfBuffer, password, progressCallback)

      // 验证结果
      expect(result).toBeInstanceOf(ArrayBuffer)
      expect(result.byteLength).toBeGreaterThan(pdfBuffer.byteLength)
      
      // 验证进度回调
      expect(progressUpdates).toContain(10)
      expect(progressUpdates).toContain(90)
      expect(progressUpdates).toContain(100)
    })

    test('应该拒绝空的 PDF 缓冲区', async () => {
      const emptyBuffer = new ArrayBuffer(0)
      const password = 'password123'

      await expect(service.encryptPdf(emptyBuffer, password))
        .rejects.toThrow('PDF 文件数据为空')
    })

    test('应该拒绝空密码', async () => {
      const pdfBuffer = createMockPdfBuffer(1000)
      const emptyPassword = ''

      await expect(service.encryptPdf(pdfBuffer, emptyPassword))
        .rejects.toThrow('密码不能为空')
    })

    test('应该拒绝已加密的 PDF 文件', async () => {
      const pdfBuffer = createMockEncryptedPdfBuffer(1000)
      const password = 'password123'

      await expect(service.encryptPdf(pdfBuffer, password))
        .rejects.toThrow('PDF 文件已经加密')
    })

    test('应该处理不同长度的密码', async () => {
      const pdfBuffer = createMockPdfBuffer(1000)
      
      // 测试短密码
      const shortPassword = '123'
      const result1 = await service.encryptPdf(pdfBuffer, shortPassword)
      expect(result1).toBeInstanceOf(ArrayBuffer)

      // 测试长密码
      const longPassword = 'a'.repeat(100)
      const result2 = await service.encryptPdf(pdfBuffer, longPassword)
      expect(result2).toBeInstanceOf(ArrayBuffer)
    })

    test('应该处理特殊字符密码', async () => {
      const pdfBuffer = createMockPdfBuffer(1000)
      const specialPassword = '!@#$%^&*()_+-=[]{}|;:,.<>?'

      const result = await service.encryptPdf(pdfBuffer, specialPassword)
      expect(result).toBeInstanceOf(ArrayBuffer)
    })

    test('应该处理 Unicode 密码', async () => {
      const pdfBuffer = createMockPdfBuffer(1000)
      const unicodePassword = '密码测试🔒'

      const result = await service.encryptPdf(pdfBuffer, unicodePassword)
      expect(result).toBeInstanceOf(ArrayBuffer)
    })

    test('加密后的文件应该能被检测为已加密', async () => {
      const pdfBuffer = createMockPdfBuffer(1000)
      const password = 'testPassword'

      const encryptedBuffer = await service.encryptPdf(pdfBuffer, password)
      const info = await service.readPdfInfo(encryptedBuffer)

      expect(info.isEncrypted).toBe(true)
    })

    test('应该处理大文件加密', async () => {
      const largePdfBuffer = createMockPdfBuffer(10 * 1024 * 1024) // 10MB
      const password = 'password123'
      const progressUpdates = []
      
      const progressCallback = (progress) => {
        progressUpdates.push(progress)
      }

      const result = await service.encryptPdf(largePdfBuffer, password, progressCallback)

      expect(result).toBeInstanceOf(ArrayBuffer)
      expect(progressUpdates.length).toBeGreaterThan(0)
    })

    test('加密过程中的错误应该被正确处理', async () => {
      const pdfBuffer = createMockPdfBuffer(1000)
      const password = 'password123'

      // 模拟加密过程中的错误
      const originalEncrypt = service.pdfcpu?.encrypt
      if (service.pdfcpu) {
        service.pdfcpu.encrypt = jest.fn().mockRejectedValue(new Error('模拟加密错误'))
      }

      await expect(service.encryptPdf(pdfBuffer, password))
        .rejects.toThrow('PDF 加密失败')

      // 恢复原始方法
      if (service.pdfcpu && originalEncrypt) {
        service.pdfcpu.encrypt = originalEncrypt
      }
    })
  })

  describe('加密参数验证', () => {
    test('应该验证 PDF 文件格式', async () => {
      const invalidBuffer = new ArrayBuffer(1000)
      const view = new Uint8Array(invalidBuffer)
      view.set([0x00, 0x00, 0x00, 0x00]) // 不是 PDF 签名
      
      const password = 'password123'

      await expect(service.encryptPdf(invalidBuffer, password))
        .rejects.toThrow('不是有效的 PDF 文件')
    })

    test('应该处理损坏的 PDF 文件', async () => {
      const corruptedBuffer = createMockPdfBuffer(100)
      const view = new Uint8Array(corruptedBuffer)
      // 破坏 PDF 结构
      view.fill(0, 50)
      
      const password = 'password123'

      // 根据实际的 pdfcpu-wasm 行为，这可能会抛出不同的错误
      await expect(service.encryptPdf(corruptedBuffer, password))
        .rejects.toThrow()
    })
  })

  describe('性能测试', () => {
    test('加密操作应该在合理时间内完成', async () => {
      const pdfBuffer = createMockPdfBuffer(1024 * 1024) // 1MB
      const password = 'password123'
      
      const startTime = Date.now()
      await service.encryptPdf(pdfBuffer, password)
      const endTime = Date.now()
      
      const duration = endTime - startTime
      expect(duration).toBeLessThan(10000) // 应该在 10 秒内完成
    })

    test('进度回调应该按预期频率调用', async () => {
      const pdfBuffer = createMockPdfBuffer(1000)
      const password = 'password123'
      const progressUpdates = []
      
      const progressCallback = (progress) => {
        progressUpdates.push(progress)
        expect(progress).toBeGreaterThanOrEqual(0)
        expect(progress).toBeLessThanOrEqual(100)
      }

      await service.encryptPdf(pdfBuffer, password, progressCallback)

      expect(progressUpdates.length).toBeGreaterThanOrEqual(3) // 至少 10%, 90%, 100%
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