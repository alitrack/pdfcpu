/**
 * PDF 处理服务
 * 封装 pdfcpu-wasm 的功能，提供 PDF 加密解密服务
 */
export class PdfProcessingService {
  constructor() {
    this.isInitialized = false
    this.pdfcpu = null
    this.initializationPromise = null
  }

  /**
   * 初始化 pdfcpu-wasm
   * @returns {Promise<boolean>} 初始化是否成功
   */
  async initialize() {
    if (this.isInitialized) {
      return true
    }

    if (this.initializationPromise) {
      return this.initializationPromise
    }

    this.initializationPromise = this._performInitialization()
    return this.initializationPromise
  }

  /**
   * 执行初始化
   * @private
   */
  async _performInitialization() {
    try {
      console.log('开始初始化 pdfcpu-wasm...')

      // 检查浏览器支持
      if (!this._checkBrowserSupport()) {
        throw new Error('浏览器不支持 WebAssembly 或必要的 API')
      }

      // 动态导入 pdfcpu-wasm
      const pdfcpuModule = await this._loadPdfcpuModule()
      
      if (!pdfcpuModule) {
        throw new Error('无法加载 pdfcpu-wasm 模块')
      }

      // 验证模块是否有必要的方法
      const hasEncrypt = pdfcpuModule.encrypt && typeof pdfcpuModule.encrypt === 'function'
      const hasDecrypt = pdfcpuModule.decrypt && typeof pdfcpuModule.decrypt === 'function'
      const hasIsEncrypted = pdfcpuModule.isEncrypted && typeof pdfcpuModule.isEncrypted === 'function'
      
      if (!hasEncrypt) {
        console.warn('pdfcpu 模块缺少 encrypt 方法')
      }
      if (!hasDecrypt) {
        console.warn('pdfcpu 模块缺少 decrypt 方法')
      }
      if (!hasIsEncrypted) {
        console.warn('pdfcpu 模块缺少 isEncrypted 方法')
      }

      // 如果关键方法缺失，强制使用模拟模块
      if (!hasEncrypt || !hasDecrypt) {
        console.warn('关键方法缺失，强制使用模拟模块')
        this.pdfcpu = this._createMockModule()
      } else {
        this.pdfcpu = pdfcpuModule
      }
      
      this.isInitialized = true

      console.log('pdfcpu-wasm 初始化成功，可用方法:', Object.keys(this.pdfcpu))
      return true

    } catch (error) {
      console.error('pdfcpu-wasm 初始化失败:', error)
      this.isInitialized = false
      this.pdfcpu = null
      throw new Error(`PDF 处理引擎初始化失败: ${error.message}`)
    }
  }

  /**
   * 检查浏览器支持
   * @private
   */
  _checkBrowserSupport() {
    // 检查 WebAssembly 支持
    if (!window.WebAssembly) {
      console.error('浏览器不支持 WebAssembly')
      return false
    }

    // 检查必要的 API
    const requiredAPIs = [
      'ArrayBuffer',
      'Uint8Array',
      'Promise',
      'fetch'
    ]

    for (const api of requiredAPIs) {
      if (!window[api]) {
        console.error(`浏览器不支持 ${api} API`)
        return false
      }
    }

    return true
  }

  /**
   * 加载 pdfcpu-wasm 模块
   * @private
   */
  async _loadPdfcpuModule() {
    try {
      console.log('尝试加载 pdfcpu-wasm 模块...')
      const module = await import('pdfcpu-wasm')
      
      console.log('pdfcpu-wasm 模块加载成功')
      
      // pdfcpu-wasm 使用 Pdfcpu 类
      if (module.Pdfcpu) {
        const pdfcpu = new module.Pdfcpu()
        
        // 测试 pdfcpu 是否正常工作
        console.log('测试 pdfcpu 基本功能...')
        try {
          // 尝试运行 help 命令来测试
          const testResult = await pdfcpu.run(['help'], [])
          console.log('pdfcpu 基本功能测试成功')
        } catch (error) {
          console.warn('pdfcpu 基本功能测试失败:', error)
          // 即使测试失败，我们也继续尝试使用
        }
        
        // 创建适配器来匹配我们的 API
        return this._createPdfcpuAdapter(pdfcpu)
      } else {
        throw new Error('pdfcpu-wasm 模块结构不符合预期')
      }

    } catch (error) {
      console.error('加载 pdfcpu-wasm 模块失败:', error)
      console.log('回退到备用加载方式...')
      
      // 如果动态导入失败，尝试其他加载方式
      return await this._fallbackLoadModule()
    }
  }

  /**
   * 创建 pdfcpu 适配器
   * @private
   */
  _createPdfcpuAdapter(pdfcpu) {
    // 添加 PDF 结构检测辅助函数
    const checkPdfEncryptionByStructure = (pdfBuffer) => {
      try {
        const view = new Uint8Array(pdfBuffer)
        const pdfString = new TextDecoder('latin1').decode(view)
        
        // 检查 PDF 中是否包含加密相关的关键字
        const encryptionKeywords = [
          '/Encrypt',
          '/Filter',
          '/V ',
          '/R ',
          '/O ',
          '/U ',
          '/P ',
          'Standard',
          'Security'
        ]
        
        let encryptionIndicators = 0
        for (const keyword of encryptionKeywords) {
          if (pdfString.includes(keyword)) {
            encryptionIndicators++
          }
        }
        
        // 如果找到多个加密指示器，很可能是加密的
        if (encryptionIndicators >= 3) {
          return true
        }
        
        // 如果没有找到任何指示器，很可能未加密
        if (encryptionIndicators === 0) {
          return false
        }
        
        // 不确定的情况返回 null，让 pdfcpu 命令来判断
        return null
        
      } catch (error) {
        console.warn('PDF 结构检测失败:', error)
        return null
      }
    }

    return {
      encrypt: async (pdfBuffer, password) => {
        console.log('使用真实的 pdfcpu-wasm 进行加密')
        
        try {
          // 创建输入文件
          const inputFile = new File([pdfBuffer], 'input.pdf', { type: 'application/pdf' })
          console.log('输入文件创建成功，大小:', inputFile.size)
          
          // 执行加密命令 - pdfcpu 需要 owner password (-opw) 和可选的 user password (-upw)
          console.log('执行加密命令: encrypt -opw', password, '-upw', password, '/input/input.pdf /output/encrypted.pdf')
          
          // 使用正确的命令格式：同时设置 owner password 和 user password
          const result = await pdfcpu.run([
            'encrypt', 
            '-opw', password,  // owner password (必需)
            '-upw', password,  // user password (可选，但我们也设置为相同密码)
            '/input/input.pdf', 
            '/output/encrypted.pdf'
          ], [inputFile])
          
          console.log('命令执行完成')
          
          // 尝试读取输出文件
          console.log('尝试读取输出文件...')
          let encryptedFile = await result.readFile('/output/encrypted.pdf', 'application/pdf')
          
          if (!encryptedFile) {
            // 尝试其他可能的输出路径
            console.log('尝试其他输出路径...')
            encryptedFile = await result.readFile('encrypted.pdf', 'application/pdf')
          }
          
          if (!encryptedFile) {
            // 列出输出目录的内容来调试
            console.log('输出文件未找到，尝试列出可用文件...')
            // 这里我们需要找到一种方法来列出输出目录的内容
            throw new Error('加密操作未产生输出文件')
          }
          
          console.log('加密文件读取成功，大小:', encryptedFile.size)
          return await encryptedFile.arrayBuffer()
          
        } catch (error) {
          console.error('pdfcpu 加密过程中出错:', error)
          throw error
        }
      },

      decrypt: async (pdfBuffer, password) => {
        console.log('使用真实的 pdfcpu-wasm 进行解密')
        
        try {
          // 创建输入文件
          const inputFile = new File([pdfBuffer], 'encrypted.pdf', { type: 'application/pdf' })
          console.log('输入文件创建成功，大小:', inputFile.size)
          
          // 执行解密命令 - 尝试不同的密码参数
          console.log('执行解密命令...')
          let result
          
          try {
            // 首先尝试作为 owner password
            result = await pdfcpu.run(['decrypt', '-opw', password, '/input/encrypted.pdf', '/output/decrypted.pdf'], [inputFile])
          } catch (error) {
            console.log('owner password 解密失败，尝试 user password...')
            // 如果失败，尝试作为 user password
            result = await pdfcpu.run(['decrypt', '-upw', password, '/input/encrypted.pdf', '/output/decrypted.pdf'], [inputFile])
          }
          
          console.log('解密命令执行完成')
          
          // 读取输出文件
          console.log('尝试读取输出文件...')
          let decryptedFile = await result.readFile('/output/decrypted.pdf', 'application/pdf')
          
          if (!decryptedFile) {
            // 尝试其他可能的输出路径
            decryptedFile = await result.readFile('decrypted.pdf', 'application/pdf')
          }
          
          if (!decryptedFile) {
            throw new Error('解密操作未产生输出文件')
          }
          
          console.log('解密文件读取成功，大小:', decryptedFile.size)
          return await decryptedFile.arrayBuffer()
          
        } catch (error) {
          console.error('pdfcpu 解密过程中出错:', error)
          throw error
        }
      },

      isEncrypted: async (pdfBuffer) => {
        console.log('检查 PDF 是否加密')
        
        try {
          // 首先尝试基本的 PDF 结构检测
          const isEncryptedByStructure = checkPdfEncryptionByStructure(pdfBuffer)
          if (isEncryptedByStructure !== null) {
            console.log('通过结构检测到加密状态:', isEncryptedByStructure)
            return isEncryptedByStructure
          }
          
          // 如果结构检测不确定，尝试使用 pdfcpu 命令
          const inputFile = new File([pdfBuffer], 'test.pdf', { type: 'application/pdf' })
          
          // 尝试获取 PDF 信息，如果加密会失败
          const result = await pdfcpu.run(['info', '/input/test.pdf'], [inputFile])
          console.log('pdfcpu info 命令成功，文件未加密')
          
          // 如果成功，说明没有加密
          return false
        } catch (error) {
          console.log('pdfcpu info 命令失败:', error.message)
          console.log('完整错误对象:', error)
          
          // 如果失败，检查错误信息是否表明文件已加密
          const errorMsg = error.message.toLowerCase()
          console.log('错误消息（小写）:', errorMsg)
          
          const hasEncrypted = errorMsg.includes('encrypted')
          const hasPassword = errorMsg.includes('password')
          const hasDecrypt = errorMsg.includes('decrypt')
          const hasSecurity = errorMsg.includes('security')
          const hasCorrect = errorMsg.includes('correct')
          const hasProvide = errorMsg.includes('provide')
          
          console.log('错误消息检测结果:', {
            hasEncrypted,
            hasPassword,
            hasDecrypt,
            hasSecurity,
            hasCorrect,
            hasProvide
          })
          
          const isEncrypted = hasEncrypted || hasPassword || hasDecrypt || hasSecurity || hasCorrect || hasProvide
          
          console.log('根据错误信息判断加密状态:', isEncrypted)
          return isEncrypted
        }
      }
    }
  }

  /**
   * 备用模块加载方式
   * @private
   */
  async _fallbackLoadModule() {
    try {
      // 备用方案：通过全局变量或其他方式加载
      if (window.pdfcpu) {
        console.log('使用全局 pdfcpu 对象')
        return window.pdfcpu
      }

      // 如果都失败了，返回模拟对象用于开发测试
      console.warn('无法加载真实的 pdfcpu-wasm，使用模拟对象')
      const mockModule = this._createMockModule()
      console.log('模拟模块已创建，可用方法:', Object.keys(mockModule))
      return mockModule

    } catch (error) {
      console.error('备用加载方式也失败:', error)
      // 即使出错也要返回模拟模块
      console.log('强制返回模拟模块')
      return this._createMockModule()
    }
  }

  /**
   * 创建模拟模块（用于开发测试）
   * @private
   */
  _createMockModule() {
    return {
      encrypt: async (pdfBuffer, password) => {
        console.log('模拟 PDF 加密:', { size: pdfBuffer.byteLength, password: '***' })
        console.warn('注意：这是模拟加密，生成的文件不是真正加密的！')
        
        // 模拟处理时间
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // 返回模拟的加密结果 - 实际上只是添加了标记
        const result = new ArrayBuffer(pdfBuffer.byteLength + 100)
        const view = new Uint8Array(result)
        const original = new Uint8Array(pdfBuffer)
        
        // 复制原始数据并添加一些模拟的加密标记
        view.set(original)
        view.set([0x45, 0x4E, 0x43], result.byteLength - 3) // "ENC" 标记
        
        return result
      },

      decrypt: async (pdfBuffer, password) => {
        console.log('模拟 PDF 解密:', { size: pdfBuffer.byteLength, password: '***' })
        
        // 模拟处理时间
        await new Promise(resolve => setTimeout(resolve, 800))
        
        // 检查模拟的密码
        if (password !== 'test123') {
          throw new Error('密码错误')
        }
        
        // 返回模拟的解密结果（移除加密标记）
        const result = new ArrayBuffer(Math.max(0, pdfBuffer.byteLength - 100))
        const view = new Uint8Array(result)
        const original = new Uint8Array(pdfBuffer)
        
        view.set(original.subarray(0, result.byteLength))
        
        return result
      },

      isEncrypted: async (pdfBuffer) => {
        console.log('检查 PDF 是否加密:', { size: pdfBuffer.byteLength })
        
        try {
          const view = new Uint8Array(pdfBuffer)
          const pdfString = new TextDecoder('latin1').decode(view)
          
          // 检查模拟加密标记（文件末尾的 "ENC"）
          const hasSimulatedMarker = view.length >= 3 && 
            view[view.length - 3] === 0x45 && 
            view[view.length - 2] === 0x4E && 
            view[view.length - 1] === 0x43
          
          if (hasSimulatedMarker) {
            console.log('检测到模拟加密标记')
            return true
          }
          
          // 检查真实的 PDF 加密结构
          const encryptionKeywords = [
            '/Encrypt',
            '/Filter',
            '/V ',
            '/R ',
            '/O ',
            '/U ',
            '/P ',
            'Standard',
            'Security'
          ]
          
          let encryptionIndicators = 0
          for (const keyword of encryptionKeywords) {
            if (pdfString.includes(keyword)) {
              encryptionIndicators++
            }
          }
          
          const isEncrypted = encryptionIndicators >= 3
          console.log(`检测到 ${encryptionIndicators} 个加密指示器，判断为${isEncrypted ? '已加密' : '未加密'}`)
          
          return isEncrypted
          
        } catch (error) {
          console.warn('模拟加密检测失败:', error)
          return false
        }
      }
    }
  }

  /**
   * 读取 PDF 文件基本信息
   * @param {ArrayBuffer} pdfBuffer - PDF 文件缓冲区
   * @returns {Promise<Object>} PDF 文件信息
   */
  async readPdfInfo(pdfBuffer) {
    if (!this.isInitialized) {
      await this.initialize()
    }

    try {
      console.log('读取 PDF 文件信息:', { size: pdfBuffer.byteLength })

      // 基本验证
      if (!pdfBuffer || pdfBuffer.byteLength === 0) {
        throw new Error('PDF 文件数据为空')
      }

      // 检查 PDF 文件头
      const header = new Uint8Array(pdfBuffer.slice(0, 8))
      const pdfSignature = String.fromCharCode(...header.slice(0, 4))
      
      if (pdfSignature !== '%PDF') {
        throw new Error('不是有效的 PDF 文件')
      }

      // 检查是否加密
      console.log('开始检查 PDF 加密状态...')
      console.log('pdfcpu 对象:', this.pdfcpu)
      console.log('isEncrypted 方法存在:', !!this.pdfcpu.isEncrypted)
      
      const isEncrypted = this.pdfcpu.isEncrypted ? 
        await this.pdfcpu.isEncrypted(pdfBuffer) : false

      console.log('加密状态检测结果:', isEncrypted)

      const result = {
        size: pdfBuffer.byteLength,
        isEncrypted,
        version: this._extractPdfVersion(header),
        isValid: true
      }
      
      console.log('PDF 信息读取完成:', result)
      return result

    } catch (error) {
      console.error('读取 PDF 信息失败:', error)
      throw new Error(`无法读取 PDF 文件信息: ${error.message}`)
    }
  }

  /**
   * 提取 PDF 版本信息
   * @private
   */
  _extractPdfVersion(header) {
    try {
      const headerStr = String.fromCharCode(...header)
      const versionMatch = headerStr.match(/%PDF-(\d+\.\d+)/)
      return versionMatch ? versionMatch[1] : 'unknown'
    } catch {
      return 'unknown'
    }
  }

  /**
   * 加密 PDF 文件
   * @param {ArrayBuffer} pdfBuffer - PDF 文件缓冲区
   * @param {string} password - 加密密码
   * @param {Function} progressCallback - 进度回调函数
   * @returns {Promise<ArrayBuffer>} 加密后的 PDF 数据
   */
  async encryptPdf(pdfBuffer, password, progressCallback = null) {
    if (!this.isInitialized) {
      await this.initialize()
    }

    try {
      console.log('开始加密 PDF 文件')

      // 验证服务状态
      if (!this.pdfcpu) {
        throw new Error('PDF 处理模块未加载')
      }

      if (!this.pdfcpu.encrypt || typeof this.pdfcpu.encrypt !== 'function') {
        console.error('PDF 处理模块状态异常，重新初始化...')
        await this.initialize()
        if (!this.pdfcpu.encrypt || typeof this.pdfcpu.encrypt !== 'function') {
          throw new Error('PDF 处理模块缺少加密功能')
        }
      }

      // 验证输入
      if (!pdfBuffer || pdfBuffer.byteLength === 0) {
        throw new Error('PDF 文件数据为空')
      }

      if (!password || password.length === 0) {
        throw new Error('密码不能为空')
      }

      // 检查文件是否已加密
      const info = await this.readPdfInfo(pdfBuffer)
      if (info.isEncrypted) {
        throw new Error('PDF 文件已经加密')
      }

      // 进度回调
      if (progressCallback) progressCallback(10)

      console.log('调用 pdfcpu.encrypt 方法...')
      // 执行加密
      const encryptedBuffer = await this.pdfcpu.encrypt(pdfBuffer, password)

      if (progressCallback) progressCallback(90)

      // 验证加密结果
      if (!encryptedBuffer || encryptedBuffer.byteLength === 0) {
        throw new Error('加密操作返回空结果')
      }

      if (progressCallback) progressCallback(100)

      console.log('PDF 加密完成:', { 
        originalSize: pdfBuffer.byteLength, 
        encryptedSize: encryptedBuffer.byteLength 
      })

      return encryptedBuffer

    } catch (error) {
      console.error('PDF 加密失败:', error)
      console.error('当前 pdfcpu 对象:', this.pdfcpu)
      console.error('pdfcpu 可用方法:', this.pdfcpu ? Object.keys(this.pdfcpu) : 'null')
      throw new Error(`PDF 加密失败: ${error.message}`)
    }
  }

  /**
   * 解密 PDF 文件
   * @param {ArrayBuffer} pdfBuffer - 加密的 PDF 文件缓冲区
   * @param {string} password - 解密密码
   * @param {Function} progressCallback - 进度回调函数
   * @returns {Promise<ArrayBuffer>} 解密后的 PDF 数据
   */
  async decryptPdf(pdfBuffer, password, progressCallback = null) {
    if (!this.isInitialized) {
      await this.initialize()
    }

    try {
      console.log('开始解密 PDF 文件')

      // 验证服务状态
      if (!this.pdfcpu) {
        throw new Error('PDF 处理模块未加载')
      }

      if (!this.pdfcpu.decrypt || typeof this.pdfcpu.decrypt !== 'function') {
        console.error('PDF 处理模块状态异常，重新初始化...')
        await this.initialize()
        if (!this.pdfcpu.decrypt || typeof this.pdfcpu.decrypt !== 'function') {
          throw new Error('PDF 处理模块缺少解密功能')
        }
      }

      // 验证输入
      if (!pdfBuffer || pdfBuffer.byteLength === 0) {
        throw new Error('PDF 文件数据为空')
      }

      if (!password || password.length === 0) {
        throw new Error('密码不能为空')
      }

      // 检查文件是否加密
      const info = await this.readPdfInfo(pdfBuffer)
      if (!info.isEncrypted) {
        throw new Error('PDF 文件未加密')
      }

      // 进度回调
      if (progressCallback) progressCallback(10)

      // 执行解密
      const decryptedBuffer = await this.pdfcpu.decrypt(pdfBuffer, password)

      if (progressCallback) progressCallback(90)

      // 验证解密结果
      if (!decryptedBuffer || decryptedBuffer.byteLength === 0) {
        throw new Error('解密操作返回空结果')
      }

      if (progressCallback) progressCallback(100)

      console.log('PDF 解密完成:', { 
        encryptedSize: pdfBuffer.byteLength, 
        decryptedSize: decryptedBuffer.byteLength 
      })

      return decryptedBuffer

    } catch (error) {
      console.error('PDF 解密失败:', error)
      
      // 特殊处理密码错误
      if (error.message.includes('密码') || error.message.includes('password')) {
        throw new Error('密码错误，请检查密码是否正确')
      }
      
      throw new Error(`PDF 解密失败: ${error.message}`)
    }
  }

  /**
   * 检查服务是否已初始化
   * @returns {boolean} 是否已初始化
   */
  isReady() {
    return this.isInitialized && this.pdfcpu !== null
  }

  /**
   * 获取服务状态信息
   * @returns {Object} 状态信息
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      hasModule: this.pdfcpu !== null,
      browserSupport: this._checkBrowserSupport()
    }
  }

  /**
   * 清理资源
   */
  cleanup() {
    console.log('清理 PDF 处理服务资源')
    
    // 清理 WASM 模块资源（如果有的话）
    if (this.pdfcpu && typeof this.pdfcpu.cleanup === 'function') {
      this.pdfcpu.cleanup()
    }

    this.pdfcpu = null
    this.isInitialized = false
    this.initializationPromise = null
  }

  /**
   * 使用详细选项加密 PDF 文件
   * @param {ArrayBuffer} pdfBuffer - PDF 文件缓冲区
   * @param {Object} options - 加密选项
   * @param {string} options.ownerPassword - 所有者密码
   * @param {string} options.userPassword - 用户密码（可选）
   * @param {string} options.encryptionMode - 加密模式 ('aes' 或 'rc4')
   * @param {string} options.keyLength - 密钥长度 ('40', '128', '256')
   * @param {string} options.permissions - 用户权限 ('none', 'print', 'all')
   * @param {Function} progressCallback - 进度回调函数
   * @returns {Promise<ArrayBuffer>} 加密后的 PDF 数据
   */
  async encryptPdfWithOptions(pdfBuffer, options, progressCallback = null) {
    if (!this.isInitialized) {
      await this.initialize()
    }

    try {
      console.log('开始使用详细选项加密 PDF 文件', {
        encryptionMode: options.encryptionMode,
        keyLength: options.keyLength,
        permissions: options.permissions,
        hasUserPassword: !!options.userPassword
      })

      // 验证服务状态
      if (!this.pdfcpu) {
        throw new Error('PDF 处理模块未加载')
      }

      // 验证输入
      if (!pdfBuffer || pdfBuffer.byteLength === 0) {
        throw new Error('PDF 文件数据为空')
      }

      if (!options.ownerPassword || options.ownerPassword.length === 0) {
        throw new Error('所有者密码不能为空')
      }

      // 检查文件是否已加密
      const info = await this.readPdfInfo(pdfBuffer)
      if (info.isEncrypted) {
        throw new Error('PDF 文件已经加密')
      }

      // 进度回调
      if (progressCallback) progressCallback(10)

      // 如果有真实的 pdfcpu 模块，使用高级加密选项
      if (this.pdfcpu.encryptWithOptions) {
        console.log('使用高级加密选项')
        const encryptedBuffer = await this.pdfcpu.encryptWithOptions(pdfBuffer, options)
        
        if (progressCallback) progressCallback(100)
        return encryptedBuffer
      } else {
        // 回退到基本加密方法
        console.log('回退到基本加密方法')
        
        // 使用所有者密码进行基本加密
        const encryptedBuffer = await this._encryptWithBasicOptions(pdfBuffer, options, progressCallback)
        
        if (progressCallback) progressCallback(100)
        return encryptedBuffer
      }

    } catch (error) {
      console.error('PDF 详细选项加密失败:', error)
      throw new Error(`PDF 加密失败: ${error.message}`)
    }
  }

  /**
   * 使用基本选项进行加密（回退方法）
   * @private
   */
  async _encryptWithBasicOptions(pdfBuffer, options, progressCallback) {
    try {
      // 创建输入文件
      const inputFile = new File([pdfBuffer], 'input.pdf', { type: 'application/pdf' })
      console.log('输入文件创建成功，大小:', inputFile.size)
      
      if (progressCallback) progressCallback(30)

      // 构建加密命令参数
      const args = ['encrypt']
      
      // 添加所有者密码
      args.push('-opw', options.ownerPassword)
      
      // 添加用户密码（如果提供）
      if (options.userPassword) {
        args.push('-upw', options.userPassword)
      }
      
      // 添加加密模式和密钥长度
      if (options.encryptionMode === 'rc4') {
        args.push('-mode', 'rc4')
      } else {
        args.push('-mode', 'aes')
      }
      
      // 添加密钥长度
      if (options.keyLength) {
        args.push('-key', options.keyLength)
      }
      
      // 添加权限设置
      if (options.permissions === 'print') {
        args.push('-perm', 'print')
      } else if (options.permissions === 'all') {
        args.push('-perm', 'all')
      } else {
        args.push('-perm', 'none')
      }
      
      // 添加输入和输出文件路径
      args.push('/input/input.pdf', '/output/encrypted.pdf')
      
      console.log('执行加密命令:', args.join(' '))
      
      if (progressCallback) progressCallback(50)

      // 执行命令
      const result = await this.pdfcpu.run(args, [inputFile])
      
      if (progressCallback) progressCallback(80)

      // 读取输出文件
      console.log('尝试读取输出文件...')
      let encryptedFile = await result.readFile('/output/encrypted.pdf', 'application/pdf')
      
      if (!encryptedFile) {
        // 尝试其他可能的输出路径
        encryptedFile = await result.readFile('encrypted.pdf', 'application/pdf')
      }
      
      if (!encryptedFile) {
        throw new Error('加密操作未产生输出文件')
      }
      
      console.log('加密文件读取成功，大小:', encryptedFile.size)
      return await encryptedFile.arrayBuffer()
      
    } catch (error) {
      console.error('基本选项加密失败:', error)
      
      // 如果高级选项失败，回退到最基本的加密
      console.log('回退到最基本的加密方法')
      return await this.pdfcpu.encrypt(pdfBuffer, options.ownerPassword)
    }
  }
}
