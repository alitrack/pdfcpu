import { OperationResult } from '../OperationResult.js'

describe('OperationResult', () => {
  describe('构造函数', () => {
    test('应该创建默认的操作结果', () => {
      const result = new OperationResult()
      
      expect(result.success).toBe(false)
      expect(result.data).toBeNull()
      expect(result.error).toBeNull()
      expect(result.originalFilename).toBe('')
      expect(result.operation).toBe('')
      expect(result.timestamp).toBeGreaterThan(0)
      expect(result.processingTime).toBe(0)
      expect(result.fileSize).toBe(0)
    })

    test('应该使用提供的选项创建结果', () => {
      const options = {
        success: true,
        data: new ArrayBuffer(100),
        originalFilename: 'test.pdf',
        operation: 'encrypt',
        processingTime: 1500,
        fileSize: 100
      }
      
      const result = new OperationResult(options)
      
      expect(result.success).toBe(true)
      expect(result.data).toBe(options.data)
      expect(result.originalFilename).toBe('test.pdf')
      expect(result.operation).toBe('encrypt')
      expect(result.processingTime).toBe(1500)
      expect(result.fileSize).toBe(100)
    })
  })

  describe('静态工厂方法', () => {
    test('success 应该创建成功结果', () => {
      const data = new ArrayBuffer(100)
      const result = OperationResult.success({
        data,
        operation: 'encrypt',
        originalFilename: 'test.pdf'
      })
      
      expect(result.success).toBe(true)
      expect(result.data).toBe(data)
      expect(result.error).toBeNull()
      expect(result.operation).toBe('encrypt')
    })

    test('failure 应该创建失败结果', () => {
      const result = OperationResult.failure('加密失败', {
        operation: 'encrypt',
        originalFilename: 'test.pdf'
      })
      
      expect(result.success).toBe(false)
      expect(result.error).toBe('加密失败')
      expect(result.data).toBeNull()
      expect(result.operation).toBe('encrypt')
    })

    test('encryptSuccess 应该创建加密成功结果', () => {
      const data = new ArrayBuffer(100)
      const result = OperationResult.encryptSuccess(data, 'test.pdf', 1000)
      
      expect(result.success).toBe(true)
      expect(result.data).toBe(data)
      expect(result.operation).toBe('encrypt')
      expect(result.originalFilename).toBe('test.pdf')
      expect(result.processingTime).toBe(1000)
      expect(result.fileSize).toBe(100)
    })

    test('decryptSuccess 应该创建解密成功结果', () => {
      const data = new ArrayBuffer(200)
      const result = OperationResult.decryptSuccess(data, 'test.pdf', 800)
      
      expect(result.success).toBe(true)
      expect(result.data).toBe(data)
      expect(result.operation).toBe('decrypt')
      expect(result.originalFilename).toBe('test.pdf')
      expect(result.processingTime).toBe(800)
      expect(result.fileSize).toBe(200)
    })

    test('encryptFailure 应该创建加密失败结果', () => {
      const result = OperationResult.encryptFailure('密码太弱', 'test.pdf')
      
      expect(result.success).toBe(false)
      expect(result.error).toBe('密码太弱')
      expect(result.operation).toBe('encrypt')
      expect(result.originalFilename).toBe('test.pdf')
    })

    test('decryptFailure 应该创建解密失败结果', () => {
      const result = OperationResult.decryptFailure('密码错误', 'test.pdf')
      
      expect(result.success).toBe(false)
      expect(result.error).toBe('密码错误')
      expect(result.operation).toBe('decrypt')
      expect(result.originalFilename).toBe('test.pdf')
    })
  })

  describe('状态检查方法', () => {
    test('isSuccess 应该检查成功状态', () => {
      const successResult = OperationResult.success()
      const failureResult = OperationResult.failure('错误')
      
      expect(successResult.isSuccess()).toBe(true)
      expect(failureResult.isSuccess()).toBe(false)
    })

    test('isFailure 应该检查失败状态', () => {
      const successResult = OperationResult.success()
      const failureResult = OperationResult.failure('错误')
      
      expect(successResult.isFailure()).toBe(false)
      expect(failureResult.isFailure()).toBe(true)
    })

    test('hasData 应该检查是否有数据', () => {
      const withData = OperationResult.success({ data: new ArrayBuffer(100) })
      const withoutData = OperationResult.success()
      const withEmptyData = OperationResult.success({ data: new ArrayBuffer(0) })
      
      expect(withData.hasData()).toBe(true)
      expect(withoutData.hasData()).toBe(false)
      expect(withEmptyData.hasData()).toBe(false)
    })
  })

  describe('描述方法', () => {
    test('getOperationDescription 应该返回操作描述', () => {
      expect(new OperationResult({ operation: 'encrypt' }).getOperationDescription()).toBe('加密')
      expect(new OperationResult({ operation: 'decrypt' }).getOperationDescription()).toBe('解密')
      expect(new OperationResult({ operation: 'unknown' }).getOperationDescription()).toBe('未知操作')
    })
  })

  describe('文件名生成', () => {
    test('getSuggestedFilename 应该生成建议的文件名', () => {
      const encryptResult = new OperationResult({
        operation: 'encrypt',
        originalFilename: 'document.pdf'
      })
      
      const decryptResult = new OperationResult({
        operation: 'decrypt',
        originalFilename: 'document.pdf'
      })
      
      const decryptEncryptedResult = new OperationResult({
        operation: 'decrypt',
        originalFilename: 'document_encrypted.pdf'
      })
      
      expect(encryptResult.getSuggestedFilename()).toBe('document_encrypted.pdf')
      expect(decryptResult.getSuggestedFilename()).toBe('document_decrypted.pdf')
      expect(decryptEncryptedResult.getSuggestedFilename()).toBe('document_decrypted.pdf')
    })

    test('getSuggestedFilename 应该处理空文件名', () => {
      const encryptResult = new OperationResult({ operation: 'encrypt' })
      const decryptResult = new OperationResult({ operation: 'decrypt' })
      
      expect(encryptResult.getSuggestedFilename()).toBe('encrypted.pdf')
      expect(decryptResult.getSuggestedFilename()).toBe('decrypted.pdf')
    })
  })

  describe('格式化方法', () => {
    test('getFormattedFileSize 应该格式化文件大小', () => {
      expect(new OperationResult({ fileSize: 0 }).getFormattedFileSize()).toBe('0 Bytes')
      expect(new OperationResult({ fileSize: 1024 }).getFormattedFileSize()).toBe('1 KB')
      expect(new OperationResult({ fileSize: 1024 * 1024 }).getFormattedFileSize()).toBe('1 MB')
    })

    test('getFormattedProcessingTime 应该格式化处理时间', () => {
      expect(new OperationResult({ processingTime: 500 }).getFormattedProcessingTime()).toBe('500ms')
      expect(new OperationResult({ processingTime: 1500 }).getFormattedProcessingTime()).toBe('1.5s')
      expect(new OperationResult({ processingTime: 2000 }).getFormattedProcessingTime()).toBe('2.0s')
    })

    test('getFormattedTimestamp 应该格式化时间戳', () => {
      const result = new OperationResult({ timestamp: 1640995200000 })
      const formatted = result.getFormattedTimestamp()
      
      expect(typeof formatted).toBe('string')
      expect(formatted).toContain('2022')
    })
  })

  describe('消息生成', () => {
    test('getSuccessMessage 应该生成成功消息', () => {
      const result = OperationResult.encryptSuccess(
        new ArrayBuffer(1024),
        'test.pdf',
        1500
      )
      
      const message = result.getSuccessMessage()
      
      expect(message).toContain('加密成功')
      expect(message).toContain('1 KB')
      expect(message).toContain('1.5s')
    })

    test('getSuccessMessage 失败时应该返回空字符串', () => {
      const result = OperationResult.failure('错误')
      
      expect(result.getSuccessMessage()).toBe('')
    })

    test('getErrorMessage 应该生成错误消息', () => {
      const result = OperationResult.encryptFailure('密码太弱')
      
      const message = result.getErrorMessage()
      
      expect(message).toContain('加密失败')
      expect(message).toContain('密码太弱')
    })

    test('getErrorMessage 成功时应该返回空字符串', () => {
      const result = OperationResult.success()
      
      expect(result.getErrorMessage()).toBe('')
    })
  })

  describe('序列化', () => {
    test('toObject 应该转换为普通对象', () => {
      const result = OperationResult.encryptSuccess(
        new ArrayBuffer(1024),
        'test.pdf',
        1500
      )
      
      const obj = result.toObject()
      
      expect(obj).toHaveProperty('success', true)
      expect(obj).toHaveProperty('operation', 'encrypt')
      expect(obj).toHaveProperty('originalFilename', 'test.pdf')
      expect(obj).toHaveProperty('hasData', true)
      expect(obj).toHaveProperty('suggestedFilename', 'test_encrypted.pdf')
      expect(obj).toHaveProperty('formattedFileSize', '1 KB')
      expect(obj).toHaveProperty('formattedProcessingTime', '1.5s')
    })

    test('toJSON 应该转换为 JSON 字符串', () => {
      const result = OperationResult.encryptSuccess(
        new ArrayBuffer(1024),
        'test.pdf',
        1500
      )
      
      const json = result.toJSON()
      
      expect(typeof json).toBe('string')
      expect(() => JSON.parse(json)).not.toThrow()
      
      const parsed = JSON.parse(json)
      expect(parsed.success).toBe(true)
      expect(parsed.operation).toBe('encrypt')
      expect(parsed).not.toHaveProperty('data') // 二进制数据应该被排除
    })
  })

  describe('验证', () => {
    test('validate 应该验证成功结果', () => {
      const validResult = OperationResult.encryptSuccess(
        new ArrayBuffer(100),
        'test.pdf',
        1000
      )
      
      const validation = validResult.validate()
      
      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })

    test('validate 应该验证失败结果', () => {
      const validFailure = OperationResult.encryptFailure('密码错误', 'test.pdf')
      
      const validation = validFailure.validate()
      
      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })

    test('validate 应该检测无效结果', () => {
      const invalidResult = new OperationResult({
        success: true, // 成功但没有数据
        data: null,
        operation: 'invalid', // 无效操作
        processingTime: -100 // 负数时间
      })
      
      const validation = invalidResult.validate()
      
      expect(validation.isValid).toBe(false)
      expect(validation.errors).toContain('成功的操作必须包含数据')
      expect(validation.errors).toContain('操作类型必须是 encrypt 或 decrypt')
      expect(validation.errors).toContain('处理时间不能为负数')
    })
  })

  describe('cleanup', () => {
    test('cleanup 应该清理数据', () => {
      const result = OperationResult.encryptSuccess(new ArrayBuffer(100), 'test.pdf')
      
      expect(result.data).not.toBeNull()
      
      result.cleanup()
      
      expect(result.data).toBeNull()
    })
  })
})