import { PdfProcessingService } from '../PdfProcessingService.js'

// 模拟 pdfcpu-wasm 模块
const mockPdfcpuModule = {
  encrypt: jest.fn(),
  decrypt: jest.fn(),
  isEncrypted: jest.fn(),
  init: jest.fn()
}

// 模拟动态导入
jest.mock('pdfcpu-wasm', () => mockPdfcpuModule, { virtual: true })

describe('PdfProcessingService', () => {
  let service

  beforeEach(() => {
    service = new PdfProcessingService()
    
    // 重置模拟函数
    jest.clearAllMocks()
    
    // 设置默认的模拟行为
    mockPdfcpuModule.encrypt.mockResolvedValue(new ArrayBuffer(1000))
    mockPdfcpuModule.decrypt.mockResolvedValue(new ArrayBuffer(800))
    mockPdfcpuModule.isEncrypted.mockResolvedValue(false)
    mockPdfcpuModule.init.mockResolvedValue()
  })

  afterEach(() => {
    service.cleanup()
  })

  describe('初始化', () => {
    test('应该正确初始化服务', () => {
      expect(service.isInitialized).toBe(false)
      expect(service.pdfcpu).toBeNull()
      expect(service.initializationPromise).toBeNull()
    })

    test('initialize 应该成功初始化', async () => {
      const result = await service.initialize()
      
      expect(result).toBe(true)
      expect(service.isInitialized).toBe(true)
      expect(service.pdfcpu).toBeTruthy()
    })

    test('重复调用 initialize 应该返回相同的 Promise', async () => {
      const promise1 = service.initialize()
      const promise2 = service.initialize()
      
      expect(promise1).toBe(promise2)
      
      const result1 = await promise1
      const result2 = await promise2
      
      expect(result1).toBe(true)
      expect(result2).toBe(true)
    })

    test('已初始化后再次调用 initialize 应该直接返回 true', async () => {
      await service.initialize()
      
      const result = await service.initialize()
      
      expect(result).toBe(true)
    })
  })

  describe('浏览器支持检查', () => {
    test('_checkBrowserSupport 应该检查必要的 API', () => {
      const result = service._checkBrowserSupport()
      
      expect(result).toBe(true)
    })

    test('缺少 WebAssembly 支持时应该返回 false', () => {
      const originalWebAssembly = window.WebAssembly
      delete window.WebAssembly
      
      const result = service._checkBrowserSupport()
      
      expect(result).toBe(false)
      
      // 恢复
      window.WebAssembly = originalWebAssembly
    })
  })

  describe('PDF 信息读取', () => {
    test('readPdfInfo 应该读取 PDF 基本信息', async () => {
      // 创建模拟的 PDF 缓冲区
      const pdfBuffer = new ArrayBuffer(1000)
      const view = new Uint8Array(pdfBuffer)
      view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
      
      mockPdfcpuModule.isEncrypted.mockResolvedValue(false)
      
      const info = await service.readPdfInfo(pdfBuffer)
      
      expect(info).toEqual({
        size: 1000,
        isEncrypted: false,
        version: '1.4',
        isValid: true
      })
    })

    test('空缓冲区应该抛出错误', async () => {
      await expect(service.readPdfInfo(new ArrayBuffer(0)))
        .rejects.toThrow('PDF 文件数据为空')
    })

    test('无效的 PDF 文件应该抛出错误', async () => {
      const invalidBuffer = new ArrayBuffer(100)
      const view = new Uint8Array(invalidBuffer)
      view.set([0x00, 0x00, 0x00, 0x00]) // 不是 PDF 签名
      
      await expect(service.readPdfInfo(invalidBuffer))
        .rejects.toThrow('不是有效的 PDF 文件')
    })
  })

  describe('PDF 加密', () => {
    test('encryptPdf 应该成功加密 PDF', async () => {
      const pdfBuffer = new ArrayBuffer(1000)
      const view = new Uint8Array(pdfBuffer)
      view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
      
      const password = 'test123'
      const progressCallback = jest.fn()
      
      mockPdfcpuModule.isEncrypted.mockResolvedValue(false)
      mockPdfcpuModule.encrypt.mockResolvedValue(new ArrayBuffer(1100))
      
      const result = await service.encryptPdf(pdfBuffer, password, progressCallback)
      
      expect(result).toBeInstanceOf(ArrayBuffer)
      expect(result.byteLength).toBe(1100)
      expect(mockPdfcpuModule.encrypt).toHaveBeenCalledWith(pdfBuffer, password)
      expect(progressCallback).toHaveBeenCalledWith(10)
      expect(progressCallback).toHaveBeenCalledWith(90)
      expect(progressCallback).toHaveBeenCalledWith(100)
    })

    test('空缓冲区应该抛出错误', async () => {
      await expect(service.encryptPdf(new ArrayBuffer(0), 'password'))
        .rejects.toThrow('PDF 文件数据为空')
    })

    test('空密码应该抛出错误', async () => {
      const pdfBuffer = new ArrayBuffer(1000)
      
      await expect(service.encryptPdf(pdfBuffer, ''))
        .rejects.toThrow('密码不能为空')
    })

    test('已加密的文件应该抛出错误', async () => {
      const pdfBuffer = new ArrayBuffer(1000)
      const view = new Uint8Array(pdfBuffer)
      view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
      
      mockPdfcpuModule.isEncrypted.mockResolvedValue(true)
      
      await expect(service.encryptPdf(pdfBuffer, 'password'))
        .rejects.toThrow('PDF 文件已经加密')
    })

    test('加密失败应该抛出错误', async () => {
      const pdfBuffer = new ArrayBuffer(1000)
      const view = new Uint8Array(pdfBuffer)
      view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
      
      mockPdfcpuModule.isEncrypted.mockResolvedValue(false)
      mockPdfcpuModule.encrypt.mockRejectedValue(new Error('加密引擎错误'))
      
      await expect(service.encryptPdf(pdfBuffer, 'password'))
        .rejects.toThrow('PDF 加密失败: 加密引擎错误')
    })
  })

  describe('PDF 解密', () => {
    test('decryptPdf 应该成功解密 PDF', async () => {
      const pdfBuffer = new ArrayBuffer(1100)
      const view = new Uint8Array(pdfBuffer)
      view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
      
      const password = 'test123'
      const progressCallback = jest.fn()
      
      mockPdfcpuModule.isEncrypted.mockResolvedValue(true)
      mockPdfcpuModule.decrypt.mockResolvedValue(new ArrayBuffer(1000))
      
      const result = await service.decryptPdf(pdfBuffer, password, progressCallback)
      
      expect(result).toBeInstanceOf(ArrayBuffer)
      expect(result.byteLength).toBe(1000)
      expect(mockPdfcpuModule.decrypt).toHaveBeenCalledWith(pdfBuffer, password)
      expect(progressCallback).toHaveBeenCalledWith(10)
      expect(progressCallback).toHaveBeenCalledWith(90)
      expect(progressCallback).toHaveBeenCalledWith(100)
    })

    test('空缓冲区应该抛出错误', async () => {
      await expect(service.decryptPdf(new ArrayBuffer(0), 'password'))
        .rejects.toThrow('PDF 文件数据为空')
    })

    test('空密码应该抛出错误', async () => {
      const pdfBuffer = new ArrayBuffer(1000)
      
      await expect(service.decryptPdf(pdfBuffer, ''))
        .rejects.toThrow('密码不能为空')
    })

    test('未加密的文件应该抛出错误', async () => {
      const pdfBuffer = new ArrayBuffer(1000)
      const view = new Uint8Array(pdfBuffer)
      view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
      
      mockPdfcpuModule.isEncrypted.mockResolvedValue(false)
      
      await expect(service.decryptPdf(pdfBuffer, 'password'))
        .rejects.toThrow('PDF 文件未加密')
    })

    test('密码错误应该抛出特定错误', async () => {
      const pdfBuffer = new ArrayBuffer(1000)
      const view = new Uint8Array(pdfBuffer)
      view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
      
      mockPdfcpuModule.isEncrypted.mockResolvedValue(true)
      mockPdfcpuModule.decrypt.mockRejectedValue(new Error('密码错误'))
      
      await expect(service.decryptPdf(pdfBuffer, 'wrongpassword'))
        .rejects.toThrow('密码错误，请检查密码是否正确')
    })
  })

  describe('状态管理', () => {
    test('isReady 应该返回正确的状态', async () => {
      expect(service.isReady()).toBe(false)
      
      await service.initialize()
      
      expect(service.isReady()).toBe(true)
    })

    test('getStatus 应该返回状态信息', () => {
      const status = service.getStatus()
      
      expect(status).toHaveProperty('isInitialized')
      expect(status).toHaveProperty('hasModule')
      expect(status).toHaveProperty('browserSupport')
      expect(status.browserSupport).toBe(true)
    })

    test('cleanup 应该清理资源', async () => {
      await service.initialize()
      
      expect(service.isReady()).toBe(true)
      
      service.cleanup()
      
      expect(service.isInitialized).toBe(false)
      expect(service.pdfcpu).toBeNull()
      expect(service.initializationPromise).toBeNull()
    })
  })

  describe('模拟模块', () => {
    test('_createMockModule 应该创建可用的模拟对象', () => {
      const mockModule = service._createMockModule()
      
      expect(mockModule).toHaveProperty('encrypt')
      expect(mockModule).toHaveProperty('decrypt')
      expect(mockModule).toHaveProperty('isEncrypted')
      expect(typeof mockModule.encrypt).toBe('function')
      expect(typeof mockModule.decrypt).toBe('function')
      expect(typeof mockModule.isEncrypted).toBe('function')
    })

    test('模拟加密应该工作', async () => {
      const mockModule = service._createMockModule()
      const pdfBuffer = new ArrayBuffer(1000)
      
      const result = await mockModule.encrypt(pdfBuffer, 'password')
      
      expect(result).toBeInstanceOf(ArrayBuffer)
      expect(result.byteLength).toBe(1100) // 原始大小 + 100
    })

    test('模拟解密应该工作', async () => {
      const mockModule = service._createMockModule()
      const pdfBuffer = new ArrayBuffer(1100)
      
      const result = await mockModule.decrypt(pdfBuffer, 'test123')
      
      expect(result).toBeInstanceOf(ArrayBuffer)
      expect(result.byteLength).toBe(1000) // 原始大小 - 100
    })

    test('模拟解密密码错误应该抛出错误', async () => {
      const mockModule = service._createMockModule()
      const pdfBuffer = new ArrayBuffer(1100)
      
      await expect(mockModule.decrypt(pdfBuffer, 'wrongpassword'))
        .rejects.toThrow('密码错误')
    })
  })
})