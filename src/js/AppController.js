import { AppState } from './models/AppState.js'
import { FileInfo } from './models/FileInfo.js'
import { FileUploadComponent } from './components/FileUploadComponent.js'
import { PwdInputComponent } from './components/PwdInputComponent.js'
import { PdfProcessingService } from './services/PdfProcessingService.js'

/**
 * 应用主控制器
 * 负责协调各组件间的交互和管理应用状态
 */
export class AppController {
  constructor() {
    // 使用新的状态管理系统
    this.appState = new AppState()
    
    // 初始化 PDF 处理服务
    this.pdfService = new PdfProcessingService()
    
    // 订阅状态变化
    this.setupStateSubscriptions()
  }

  /**
   * 设置状态订阅
   */
  setupStateSubscriptions() {
    // 订阅错误状态变化
    this.appState.subscribe((newState, prevState, changedKeys) => {
      if (changedKeys.has('error') && newState.error) {
        this.handleError(newState.error)
      }
    }, ['error'])

    // 订阅处理状态变化
    this.appState.subscribe((newState, prevState, changedKeys) => {
      if (changedKeys.has('isProcessing')) {
        this.updateProcessingUI(newState.isProcessing)
      }
    }, ['isProcessing'])

    // 订阅进度变化
    this.appState.subscribe((newState, prevState, changedKeys) => {
      if (changedKeys.has('progress')) {
        this.updateProgressUI(newState.progress)
      }
    }, ['progress'])

    // 订阅结果变化
    this.appState.subscribe((newState, prevState, changedKeys) => {
      if (changedKeys.has('result') || changedKeys.has('error')) {
        if (!newState.isProcessing) {
          this.showResult()
        }
      }
    }, ['result', 'error'])
  }

  /**
   * 初始化应用
   */
  async initialize() {
    console.log('PDF 加密解密应用初始化中...')
    
    try {
      // 检查浏览器兼容性
      this.checkBrowserCompatibility()
      
      // 初始化 UI 组件
      this.initializeUI()
      
      // 初始化 PDF 处理服务
      await this.initializePdfService()
      
      console.log('应用初始化完成')
    } catch (error) {
      console.error('应用初始化失败:', error)
      this.appState.setError('应用初始化失败，请刷新页面重试')
    }
  }

  /**
   * 初始化 PDF 处理服务
   */
  async initializePdfService() {
    try {
      console.log('初始化 PDF 处理服务...')
      
      const success = await this.pdfService.initialize()
      
      if (success) {
        this.appState.setPdfcpuReady(true)
        console.log('PDF 处理服务初始化成功')
      } else {
        throw new Error('PDF 处理服务初始化失败')
      }
      
    } catch (error) {
      console.error('PDF 处理服务初始化失败:', error)
      this.appState.setPdfcpuReady(false)
      
      // 显示用户友好的错误信息
      this.appState.setError('PDF 处理引擎加载失败，部分功能可能不可用')
    }
  }

  /**
   * 检查浏览器兼容性
   */
  checkBrowserCompatibility() {
    // 检查必要的 API 支持
    if (!window.File || !window.FileReader || !window.FileList || !window.Blob) {
      throw new Error('浏览器不支持文件处理功能')
    }

    if (!window.WebAssembly) {
      throw new Error('浏览器不支持 WebAssembly')
    }

    console.log('浏览器兼容性检查通过')
  }

  /**
   * 初始化 UI 组件
   */
  initializeUI() {
    // 获取 DOM 元素
    this.elements = {
      uploadSection: document.getElementById('upload-section'),
      encryptBtn: document.getElementById('encrypt-btn'),
      decryptBtn: document.getElementById('decrypt-btn'),
      passwordSection: document.getElementById('password-section'),
      progressSection: document.getElementById('progress-section'),
      resultSection: document.getElementById('result-section')
    }

    // 初始化文件上传组件
    this.initializeFileUploadComponent()

    // 初始化密码输入组件
    this.initializePwdInputComponent()

    // 绑定其他事件监听器
    this.bindEvents()
    
    // 绑定结果区域的事件
    this.bindResultEvents()
  }

  /**
   * 初始化文件上传组件
   */
  initializeFileUploadComponent() {
    this.fileUploadComponent = new FileUploadComponent(this.elements.uploadSection, {
      acceptedTypes: ['.pdf'],
      maxFileSize: 200 * 1024 * 1024, // 200MB
      onFileSelect: (file, fileInfo) => {
        this.handleFileSelect(file, fileInfo)
      },
      onFileValidationError: (errors) => {
        this.appState.setError(errors.join(', '))
      },
      onDragStateChange: (isDragOver) => {
        console.log('拖拽状态:', isDragOver)
      }
    })
  }

  /**
   * 初始化密码输入组件
   */
  initializePwdInputComponent() {
    this.PwdInputComponent = new PwdInputComponent(this.elements.passwordSection, {
      showStrengthIndicator: true,
      minLength: 6,
      maxLength: 128,
      onPasswordSubmit: (password, mode) => {
        this.handlePasswordSubmit(password, mode)
      },
      onCancel: (mode) => {
        this.handlePasswordCancel(mode)
      }
    })
  }

  /**
   * 绑定事件监听器
   */
  bindEvents() {
    // 操作按钮
    if (this.elements.encryptBtn) {
      this.elements.encryptBtn.addEventListener('click', () => {
        this.handleEncryptRequest()
      })
    }

    if (this.elements.decryptBtn) {
      this.elements.decryptBtn.addEventListener('click', () => {
        this.handleDecryptRequest()
      })
    }
  }

  /**
   * 绑定结果区域的事件
   */
  bindResultEvents() {
    // 重试按钮
    const retryBtn = document.getElementById('retry-btn')
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        // 重试上一次操作
        const operation = this.appState.get('currentOperation')
        if (operation === 'encrypt') {
          this.handleEncryptRequest()
        } else if (operation === 'decrypt') {
          this.handleDecryptRequest()
        }
      })
    }

    // 新操作按钮
    const newOperationBtn = document.getElementById('new-operation-btn')
    if (newOperationBtn) {
      newOperationBtn.addEventListener('click', () => {
        this.resetApplication()
      })
    }
  }

  /**
   * 处理文件选择
   */
  async handleFileSelect(file, fileInfo) {
    console.log('文件选择:', file.name)

    try {
      // 更新应用状态
      this.appState.setFile(file)

      // 清除之前的错误
      this.appState.clearError()

      // 读取文件内容
      const fileBuffer = await this.readFileAsArrayBuffer(file)
      this.appState.setFileBuffer(fileBuffer)

      // 如果 PDF 服务已就绪，读取 PDF 信息
      if (this.pdfService.isReady()) {
        try {
          console.log('PDF 服务已就绪，开始读取 PDF 信息...')
          const pdfInfo = await this.pdfService.readPdfInfo(fileBuffer)
          console.log('PDF 信息读取结果:', pdfInfo)
          
          // 更新文件信息中的加密状态
          console.log('更新文件信息前的加密状态:', fileInfo.isEncrypted)
          fileInfo.isEncrypted = pdfInfo.isEncrypted
          console.log('更新文件信息后的加密状态:', fileInfo.isEncrypted)
          
          if (pdfInfo.isEncrypted) {
            console.log('检测到加密的 PDF 文件')
          } else {
            console.log('检测到未加密的 PDF 文件')
          }
          
          // 重新更新 UI 显示加密状态
          if (this.fileUploadComponent) {
            console.log('更新文件上传组件的加密状态显示')
            this.fileUploadComponent.displayEncryptionStatus(fileInfo)
            this.fileUploadComponent.adjustActionButtons(fileInfo)
          }
          
        } catch (error) {
          console.warn('读取 PDF 信息失败:', error.message)
          // 不阻止文件加载，只是无法获取详细信息
        }
      } else {
        console.log('PDF 服务未就绪，跳过加密状态检测')
      }

      console.log('文件已加载:', fileInfo.getFormattedSize())
      
    } catch (error) {
      console.error('文件处理失败:', error)
      this.appState.setError('文件读取失败: ' + error.message)
    }
  }

  /**
   * 将文件读取为 ArrayBuffer
   */
  readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        resolve(e.target.result)
      }
      
      reader.onerror = () => {
        reject(new Error('文件读取失败'))
      }
      
      reader.readAsArrayBuffer(file)
    })
  }



  /**
   * 处理加密请求
   */
  handleEncryptRequest() {
    console.log('请求加密文件')
    
    // 检查是否有文件
    if (!this.appState.get('currentFile')) {
      this.appState.setError('请先选择要加密的 PDF 文件')
      return
    }

    // 检查 PDF 服务是否就绪
    if (!this.pdfService.isReady()) {
      this.appState.setError('PDF 处理引擎未就绪，请刷新页面重试')
      return
    }

    // 显示密码输入界面
    this.showPasswordInput('encrypt')
  }

  /**
   * 处理解密请求
   */
  handleDecryptRequest() {
    console.log('请求解密文件')
    
    // 检查是否有文件
    if (!this.appState.get('currentFile')) {
      this.appState.setError('请先选择要解密的 PDF 文件')
      return
    }

    // 检查 PDF 服务是否就绪
    if (!this.pdfService.isReady()) {
      this.appState.setError('PDF 处理引擎未就绪，请刷新页面重试')
      return
    }

    // 显示密码输入界面
    this.showPasswordInput('decrypt')
  }

  /**
   * 显示密码输入界面
   */
  showPasswordInput(operation) {
    console.log('显示密码输入界面:', operation)
    
    // 使用新的密码输入组件
    if (this.PwdInputComponent) {
      this.PwdInputComponent.show(operation)
      
      // 绑定确认和取消按钮事件
      this.bindPasswordEvents(operation)
    }
  }



  /**
   * 绑定密码相关事件
   */
  bindPasswordEvents(operation) {
    // 确认按钮
    const confirmBtn = document.getElementById('confirm-password')
    const cancelBtn = document.getElementById('cancel-password')
    
    // 移除旧的事件监听器
    const newConfirmBtn = confirmBtn.cloneNode(true)
    const newCancelBtn = cancelBtn.cloneNode(true)
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn)
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn)
    
    // 添加新的事件监听器
    newConfirmBtn.addEventListener('click', () => {
      this.handlePasswordConfirm(operation)
    })
    
    newCancelBtn.addEventListener('click', () => {
      this.handlePasswordCancel(operation)
    })
  }



  /**
   * 处理密码确认
   */
  handlePasswordConfirm(operation) {
    if (operation === 'encrypt') {
      this.handleEncryptionConfirm()
    } else {
      this.handleDecryptionConfirm()
    }
  }

  /**
   * 处理加密确认
   */
  handleEncryptionConfirm() {
    if (!this.PwdInputComponent) return
    
    // 验证输入
    const validation = this.PwdInputComponent.validateInput()
    if (!validation.valid) {
      this.showPasswordError(validation.message)
      return
    }
    
    // 获取加密参数
    const encryptionOptions = this.PwdInputComponent.getEncryptionOptions()
    if (!encryptionOptions) {
      this.showPasswordError('获取加密参数失败')
      return
    }
    
    // 隐藏密码输入界面
    this.hidePasswordInput()
    
    // 执行加密
    this.performEncryptionWithOptions({
      ownerPassword: encryptionOptions.ownerPassword,
      userPassword: encryptionOptions.userPassword || null,
      encryptionMode: encryptionOptions.encryptionMode,
      keyLength: encryptionOptions.keyLength,
      permissions: encryptionOptions.permissions
    })
  }

  /**
   * 处理解密确认
   */
  handleDecryptionConfirm() {
    if (!this.PwdInputComponent) return
    
    // 验证输入
    const validation = this.PwdInputComponent.validateInput()
    if (!validation.valid) {
      this.showPasswordError(validation.message)
      return
    }
    
    // 获取解密密码
    const password = this.PwdInputComponent.getDecryptionPassword()
    if (!password) {
      this.showPasswordError('请输入解密密码')
      return
    }
    
    // 隐藏密码输入界面
    this.hidePasswordInput()
    
    // 执行解密
    this.performDecryption(password)
  }

  /**
   * 处理密码取消
   */
  handlePasswordCancel(operation) {
    console.log('用户取消了密码输入:', operation)
    this.hidePasswordInput()
  }

  /**
   * 隐藏密码输入界面
   */
  hidePasswordInput() {
    if (this.PwdInputComponent) {
      this.PwdInputComponent.hide()
    }
  }

  /**
   * 显示密码错误
   */
  showPasswordError(message) {
    // 临时使用 alert，可以后续改为更好的错误显示
    alert(message)
  }

  /**
   * 执行加密操作（带详细选项）
   */
  async performEncryptionWithOptions(options) {
    try {
      this.appState.startProcessing('encrypt')
      
      const fileBuffer = this.appState.get('currentFileBuffer')
      const fileName = this.appState.get('currentFile').name
      
      console.log('开始加密 PDF 文件，参数:', {
        mode: options.encryptionMode,
        keyLength: options.keyLength,
        permissions: options.permissions,
        hasUserPassword: !!options.userPassword
      })
      
      const encryptedBuffer = await this.pdfService.encryptPdfWithOptions(
        fileBuffer, 
        options,
        (progress) => {
          this.appState.updateProgress(progress)
        }
      )
      
      // 创建操作结果
      const result = {
        success: true,
        data: encryptedBuffer,
        operation: 'encrypt',
        originalFilename: fileName
      }
      
      this.appState.completeProcessing(result)
      
      console.log('PDF 加密完成')
      
    } catch (error) {
      console.error('加密失败:', error)
      this.appState.setError('加密失败: ' + error.message)
    }
  }

  /**
   * 执行加密操作（简单版本，保持向后兼容）
   */
  async performEncryption(password) {
    return this.performEncryptionWithOptions({
      ownerPassword: password,
      userPassword: password,
      encryptionMode: 'aes',
      keyLength: '256',
      permissions: 'none'
    })
  }

  /**
   * 执行解密操作
   */
  async performDecryption(password) {
    try {
      this.appState.startProcessing('decrypt')
      
      const fileBuffer = this.appState.get('currentFileBuffer')
      const fileName = this.appState.get('currentFile').name
      
      console.log('开始解密 PDF 文件...')
      
      // 更新进度消息
      this.updateProgressMessage('正在验证密码...')
      
      const decryptedBuffer = await this.pdfService.decryptPdf(
        fileBuffer, 
        password,
        (progress) => {
          this.appState.updateProgress(progress)
          
          // 根据进度更新消息
          if (progress < 30) {
            this.updateProgressMessage('正在验证密码...')
          } else if (progress < 70) {
            this.updateProgressMessage('正在解密文件...')
          } else {
            this.updateProgressMessage('正在生成解密文件...')
          }
        }
      )
      
      // 创建操作结果
      const result = {
        success: true,
        data: decryptedBuffer,
        operation: 'decrypt',
        originalFilename: fileName
      }
      
      this.appState.completeProcessing(result)
      
      console.log('PDF 解密完成')
      
    } catch (error) {
      console.error('解密失败:', error)
      
      // 提供更友好的错误消息
      let errorMessage = '解密失败'
      
      if (error.message.includes('密码错误') || error.message.includes('password')) {
        errorMessage = '密码错误，请检查密码是否正确'
      } else if (error.message.includes('未加密')) {
        errorMessage = '此PDF文件未加密，无需解密'
      } else if (error.message.includes('文件损坏') || error.message.includes('invalid')) {
        errorMessage = 'PDF文件可能已损坏，无法解密'
      } else if (error.message.includes('不支持') || error.message.includes('unsupported')) {
        errorMessage = '不支持的加密格式，请尝试其他工具'
      } else {
        errorMessage = `解密失败: ${error.message}`
      }
      
      this.appState.setError(errorMessage)
    }
  }

  /**
   * 更新进度消息
   */
  updateProgressMessage(message) {
    const progressMessage = document.getElementById('progress-message')
    if (progressMessage) {
      progressMessage.textContent = message
    }
  }

  /**
   * 重置应用状态
   */
  resetApplication() {
    // 重置状态
    this.appState.reset()

    // 重置文件上传组件
    if (this.fileUploadComponent) {
      this.fileUploadComponent.reset()
    }
    
    // 隐藏其他区域
    if (this.elements.passwordSection) {
      this.elements.passwordSection.classList.add('hidden')
    }
    if (this.elements.progressSection) {
      this.elements.progressSection.classList.add('hidden')
    }
    if (this.elements.resultSection) {
      this.elements.resultSection.classList.add('hidden')
    }

    console.log('应用状态已重置')
  }

  /**
   * 处理错误
   */
  handleError(error) {
    console.error('错误:', error.message)
    alert(error.message) // 临时使用 alert，后续会实现更好的错误显示
  }

  /**
   * 更新处理状态 UI
   */
  updateProcessingUI(isProcessing) {
    console.log('处理状态:', isProcessing)
    
    if (isProcessing) {
      // 显示进度区域
      if (this.elements.progressSection) {
        this.elements.progressSection.classList.remove('hidden')
      }
      
      // 隐藏其他区域
      if (this.elements.resultSection) {
        this.elements.resultSection.classList.add('hidden')
      }
      
      // 更新进度标题
      const progressTitle = document.getElementById('progress-title')
      if (progressTitle) {
        const operation = this.appState.get('currentOperation')
        progressTitle.textContent = operation === 'encrypt' ? '正在加密...' : '正在解密...'
      }
      
      // 重置进度条
      this.updateProgressUI(0)
      
    } else {
      // 隐藏进度区域
      if (this.elements.progressSection) {
        this.elements.progressSection.classList.add('hidden')
      }
      
      // 显示结果区域
      this.showResult()
    }
  }

  /**
   * 更新进度 UI
   */
  updateProgressUI(progress) {
    console.log('进度:', progress + '%')
    
    // 更新进度条
    const progressFill = document.getElementById('progress-fill')
    if (progressFill) {
      progressFill.style.width = progress + '%'
    }
    
    // 更新进度消息
    const progressMessage = document.getElementById('progress-message')
    if (progressMessage) {
      const operation = this.appState.get('currentOperation')
      const operationText = operation === 'encrypt' ? '加密' : '解密'
      progressMessage.textContent = `${operationText}进度: ${Math.round(progress)}%`
    }
  }

  /**
   * 显示操作结果
   */
  showResult() {
    const result = this.appState.get('result')
    const error = this.appState.get('error')
    
    if (!this.elements.resultSection) return
    
    // 显示结果区域
    this.elements.resultSection.classList.remove('hidden')
    
    const successResult = document.getElementById('success-result')
    const errorResult = document.getElementById('error-result')
    
    if (error) {
      // 显示错误结果
      if (successResult) successResult.classList.add('hidden')
      if (errorResult) {
        errorResult.classList.remove('hidden')
        const errorMessage = document.getElementById('error-message')
        if (errorMessage) {
          errorMessage.textContent = error.message
        }
      }
    } else if (result && result.success) {
      // 显示成功结果
      if (errorResult) errorResult.classList.add('hidden')
      if (successResult) {
        successResult.classList.remove('hidden')
        const successMessage = document.getElementById('success-message')
        if (successMessage) {
          const operation = result.operation === 'encrypt' ? '加密' : '解密'
          successMessage.textContent = `PDF ${operation}成功！`
        }
        
        // 设置下载按钮
        const downloadBtn = document.getElementById('download-btn')
        if (downloadBtn && result.data) {
          downloadBtn.onclick = () => {
            this.downloadResult(result)
          }
        }
      }
    }
  }

  /**
   * 下载处理结果
   */
  downloadResult(result) {
    try {
      const blob = new Blob([result.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      
      const a = document.createElement('a')
      a.href = url
      a.download = this.generateDownloadFilename(result)
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      
      URL.revokeObjectURL(url)
      
      console.log('文件下载完成')
    } catch (error) {
      console.error('下载失败:', error)
      this.appState.setError('文件下载失败: ' + error.message)
    }
  }

  /**
   * 生成下载文件名
   */
  generateDownloadFilename(result) {
    const originalName = result.originalFilename || 'document.pdf'
    const baseName = originalName.replace(/\.pdf$/i, '')
    const suffix = result.operation === 'encrypt' ? '_encrypted' : '_decrypted'
    
    return `${baseName}${suffix}.pdf`
  }

  /**
   * 获取当前状态摘要（用于调试）
   */
  getStateSummary() {
    return {
      ...this.appState.getSummary(),
      pdfServiceReady: this.pdfService.isReady(),
      pdfServiceStatus: this.pdfService.getStatus()
    }
  }

  /**
   * 销毁应用
   */
  destroy() {
    // 清理 PDF 服务
    if (this.pdfService) {
      this.pdfService.cleanup()
    }

    // 重置应用状态
    this.resetApplication()

    console.log('应用已销毁')
  }
}