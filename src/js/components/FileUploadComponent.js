import { FileInfo } from '../models/FileInfo.js'

/**
 * 文件上传组件
 * 处理文件拖拽、选择、验证和显示
 */
export class FileUploadComponent {
  constructor(container, options = {}) {
    this.container = container
    this.options = {
      acceptedTypes: ['.pdf'],
      maxFileSize: 200 * 1024 * 1024, // 200MB
      allowMultiple: false,
      ...options
    }
    
    // 回调函数
    this.onFileSelect = options.onFileSelect || (() => {})
    this.onFileValidationError = options.onFileValidationError || (() => {})
    this.onDragStateChange = options.onDragStateChange || (() => {})
    
    // 状态
    this.isDragOver = false
    this.currentFile = null
    
    // DOM 元素
    this.elements = {}
    
    this.initialize()
  }

  /**
   * 初始化组件
   */
  initialize() {
    this.findElements()
    this.setupEventListeners()
    this.updateUI()
  }

  /**
   * 查找 DOM 元素
   */
  findElements() {
    this.elements = {
      uploadArea: this.container.querySelector('.upload-area'),
      fileInput: this.container.querySelector('#file-input'),
      selectFileBtn: this.container.querySelector('#select-file-btn'),
      fileInfo: this.container.querySelector('#file-info'),
      fileName: this.container.querySelector('#file-name'),
      fileSize: this.container.querySelector('#file-size'),
      fileType: this.container.querySelector('#file-type'),
      resetBtn: this.container.querySelector('#reset-btn')
    }

    // 验证必需的元素是否存在
    if (!this.elements.uploadArea || !this.elements.fileInput) {
      throw new Error('FileUploadComponent: 缺少必需的 DOM 元素')
    }
  }

  /**
   * 设置事件监听器
   */
  setupEventListeners() {
    // 点击选择文件
    if (this.elements.selectFileBtn) {
      this.elements.selectFileBtn.addEventListener('click', () => {
        this.openFileDialog()
      })
    }

    // 点击上传区域也能选择文件
    this.elements.uploadArea.addEventListener('click', (e) => {
      // 避免在按钮上重复触发
      if (e.target !== this.elements.selectFileBtn) {
        this.openFileDialog()
      }
    })

    // 文件输入变化
    this.elements.fileInput.addEventListener('change', (e) => {
      this.handleFileInputChange(e)
    })

    // 拖拽事件
    this.setupDragAndDrop()

    // 重置按钮
    if (this.elements.resetBtn) {
      this.elements.resetBtn.addEventListener('click', () => {
        this.reset()
      })
    }
  }

  /**
   * 设置拖拽上传功能
   */
  setupDragAndDrop() {
    const uploadArea = this.elements.uploadArea

    // 防止默认的拖拽行为
    ;['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      uploadArea.addEventListener(eventName, this.preventDefaults, false)
      document.body.addEventListener(eventName, this.preventDefaults, false)
    })

    // 拖拽进入和悬停
    ;['dragenter', 'dragover'].forEach(eventName => {
      uploadArea.addEventListener(eventName, () => {
        this.handleDragEnter()
      }, false)
    })

    // 拖拽离开
    uploadArea.addEventListener('dragleave', (e) => {
      this.handleDragLeave(e)
    }, false)

    // 文件放置
    uploadArea.addEventListener('drop', (e) => {
      this.handleDrop(e)
    }, false)
  }

  /**
   * 阻止默认事件
   */
  preventDefaults(e) {
    e.preventDefault()
    e.stopPropagation()
  }

  /**
   * 处理拖拽进入
   */
  handleDragEnter() {
    if (!this.isDragOver) {
      this.isDragOver = true
      this.elements.uploadArea.classList.add('drag-over')
      this.onDragStateChange(true)
    }
  }

  /**
   * 处理拖拽离开
   */
  handleDragLeave(e) {
    // 只有当鼠标真正离开上传区域时才处理
    if (!this.elements.uploadArea.contains(e.relatedTarget)) {
      this.isDragOver = false
      this.elements.uploadArea.classList.remove('drag-over')
      this.onDragStateChange(false)
    }
  }

  /**
   * 处理文件放置
   */
  handleDrop(e) {
    this.isDragOver = false
    this.elements.uploadArea.classList.remove('drag-over')
    this.onDragStateChange(false)

    const files = e.dataTransfer.files
    if (files.length > 0) {
      this.handleFileSelection(files[0])
    }
  }

  /**
   * 打开文件选择对话框
   */
  openFileDialog() {
    this.elements.fileInput.click()
  }

  /**
   * 处理文件输入变化
   */
  handleFileInputChange(e) {
    const files = e.target.files
    if (files.length > 0) {
      this.handleFileSelection(files[0])
    }
  }

  /**
   * 处理文件选择
   */
  handleFileSelection(file) {
    console.log('文件选择:', file.name)

    // 创建文件信息对象
    const fileInfo = FileInfo.fromFile(file)

    // 验证文件
    const validation = this.validateFile(fileInfo)
    if (!validation.isValid) {
      this.handleValidationError(validation.errors)
      return
    }

    // 保存当前文件
    this.currentFile = file

    // 显示文件信息
    this.displayFileInfo(fileInfo)

    // 触发回调
    this.onFileSelect(file, fileInfo)
  }

  /**
   * 验证文件
   */
  validateFile(fileInfo) {
    const errors = []

    // 使用 FileInfo 的内置验证
    const basicValidation = fileInfo.validate()
    if (!basicValidation.isValid) {
      errors.push(...basicValidation.errors)
    }

    // 额外的组件级验证
    if (this.options.maxFileSize && fileInfo.size > this.options.maxFileSize) {
      errors.push(`文件大小不能超过 ${this.formatFileSize(this.options.maxFileSize)}`)
    }

    // 检查文件类型
    if (this.options.acceptedTypes.length > 0) {
      const extension = '.' + fileInfo.getExtension()
      const isAccepted = this.options.acceptedTypes.some(type => 
        type.toLowerCase() === extension.toLowerCase()
      )
      
      if (!isAccepted) {
        errors.push(`只支持以下文件类型: ${this.options.acceptedTypes.join(', ')}`)
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 处理验证错误
   */
  handleValidationError(errors) {
    console.error('文件验证失败:', errors)
    
    // 添加错误样式
    this.showErrorState()
    
    // 触发回调
    this.onFileValidationError(errors)
    
    // 2秒后清除错误状态
    setTimeout(() => {
      this.clearErrorState()
    }, 2000)
  }

  /**
   * 显示错误状态
   */
  showErrorState() {
    this.elements.uploadArea.classList.add('error')
    this.elements.uploadArea.classList.remove('drag-over', 'processing')
  }

  /**
   * 清除错误状态
   */
  clearErrorState() {
    this.elements.uploadArea.classList.remove('error')
  }

  /**
   * 显示处理状态
   */
  showProcessingState() {
    this.elements.uploadArea.classList.add('processing')
    this.elements.uploadArea.classList.remove('drag-over', 'error')
  }

  /**
   * 清除处理状态
   */
  clearProcessingState() {
    this.elements.uploadArea.classList.remove('processing')
  }

  /**
   * 显示文件信息
   */
  displayFileInfo(fileInfo) {
    // 显示基本文件信息
    if (this.elements.fileName) {
      this.elements.fileName.textContent = fileInfo.name
    }
    
    if (this.elements.fileSize) {
      this.elements.fileSize.textContent = fileInfo.getFormattedSize()
    }
    
    if (this.elements.fileType) {
      this.elements.fileType.textContent = fileInfo.type || 'application/pdf'
    }

    // 显示加密状态
    this.displayEncryptionStatus(fileInfo)

    // 根据加密状态调整操作按钮
    this.adjustActionButtons(fileInfo)

    // 添加文件加载动画
    this.showFileLoadingAnimation()

    // 显示文件信息区域，隐藏上传区域
    setTimeout(() => {
      if (this.elements.fileInfo) {
        this.elements.fileInfo.classList.remove('hidden')
        this.elements.fileInfo.classList.add('fade-in')
      }
      
      this.elements.uploadArea.style.display = 'none'
      this.clearProcessingState()
    }, 500)
  }

  /**
   * 显示加密状态
   */
  displayEncryptionStatus(fileInfo) {
    const encryptionStatus = document.getElementById('encryption-status')
    const encryptionStatusText = document.getElementById('encryption-status-text')
    
    if (encryptionStatus && encryptionStatusText) {
      // 显示加密状态
      encryptionStatus.classList.remove('hidden')
      
      if (fileInfo.isEncrypted === true) {
        encryptionStatus.className = 'encryption-status encrypted'
        encryptionStatusText.textContent = '已加密'
      } else if (fileInfo.isEncrypted === false) {
        encryptionStatus.className = 'encryption-status not-encrypted'
        encryptionStatusText.textContent = '未加密'
      } else {
        encryptionStatus.className = 'encryption-status'
        encryptionStatusText.textContent = '检测中...'
        
        // 如果状态未知，稍后再次检查
        setTimeout(() => {
          if (fileInfo.isEncrypted === true) {
            encryptionStatus.className = 'encryption-status encrypted'
            encryptionStatusText.textContent = '已加密'
            this.adjustActionButtons(fileInfo)
          } else if (fileInfo.isEncrypted === false) {
            encryptionStatus.className = 'encryption-status not-encrypted'
            encryptionStatusText.textContent = '未加密'
            this.adjustActionButtons(fileInfo)
          }
        }, 2000)
      }
    }
  }

  /**
   * 根据加密状态调整操作按钮
   */
  adjustActionButtons(fileInfo) {
    const encryptBtn = document.getElementById('encrypt-btn')
    const decryptBtn = document.getElementById('decrypt-btn')
    
    if (encryptBtn && decryptBtn) {
      // 移除之前的推荐标记
      encryptBtn.classList.remove('recommended')
      decryptBtn.classList.remove('recommended')
      
      if (fileInfo.isEncrypted === true) {
        // 文件已加密，推荐解密
        decryptBtn.classList.add('recommended')
        encryptBtn.disabled = true
        encryptBtn.title = '文件已加密，无法再次加密'
        decryptBtn.disabled = false
        decryptBtn.title = '解密此加密的PDF文件'
      } else if (fileInfo.isEncrypted === false) {
        // 文件未加密，推荐加密
        encryptBtn.classList.add('recommended')
        encryptBtn.disabled = false
        encryptBtn.title = '为此PDF文件添加密码保护'
        decryptBtn.disabled = true
        decryptBtn.title = '文件未加密，无需解密'
      } else {
        // 状态未知，两个按钮都可用
        encryptBtn.disabled = false
        decryptBtn.disabled = false
        encryptBtn.title = '为PDF文件添加密码保护'
        decryptBtn.title = '如果文件已加密，可以解密'
      }
    }
  }

  /**
   * 显示文件加载动画
   */
  showFileLoadingAnimation() {
    this.showProcessingState()
    
    // 更新上传区域内容显示加载状态
    const uploadIcon = this.elements.uploadArea.querySelector('.upload-icon')
    const uploadTitle = this.elements.uploadArea.querySelector('h2')
    const uploadDesc = this.elements.uploadArea.querySelector('p')
    
    if (uploadIcon) uploadIcon.textContent = '⏳'
    if (uploadTitle) uploadTitle.textContent = '正在处理文件...'
    if (uploadDesc) uploadDesc.textContent = '请稍候，正在验证文件格式'
  }

  /**
   * 恢复上传区域原始内容
   */
  restoreUploadAreaContent() {
    const uploadIcon = this.elements.uploadArea.querySelector('.upload-icon')
    const uploadTitle = this.elements.uploadArea.querySelector('h2')
    const uploadDesc = this.elements.uploadArea.querySelector('p')
    
    if (uploadIcon) uploadIcon.textContent = '📄'
    if (uploadTitle) uploadTitle.textContent = '选择或拖拽 PDF 文件'
    if (uploadDesc) uploadDesc.textContent = '支持拖拽上传或点击选择文件'
  }

  /**
   * 重置组件状态
   */
  reset() {
    // 重置状态
    this.currentFile = null
    this.isDragOver = false

    // 重置 UI
    this.elements.fileInput.value = ''
    this.elements.uploadArea.classList.remove('drag-over', 'processing', 'error')
    this.elements.uploadArea.style.display = 'block'

    if (this.elements.fileInfo) {
      this.elements.fileInfo.classList.add('hidden')
      this.elements.fileInfo.classList.remove('fade-in')
    }

    // 清空文件信息显示
    if (this.elements.fileName) this.elements.fileName.textContent = ''
    if (this.elements.fileSize) this.elements.fileSize.textContent = ''
    if (this.elements.fileType) this.elements.fileType.textContent = ''

    // 恢复上传区域原始内容
    this.restoreUploadAreaContent()

    console.log('文件上传组件已重置')
  }

  /**
   * 更新 UI 状态
   */
  updateUI() {
    // 根据当前状态更新 UI
    if (this.currentFile) {
      // 有文件时的状态
      this.elements.uploadArea.style.display = 'none'
      if (this.elements.fileInfo) {
        this.elements.fileInfo.classList.remove('hidden')
      }
    } else {
      // 无文件时的状态
      this.elements.uploadArea.style.display = 'block'
      if (this.elements.fileInfo) {
        this.elements.fileInfo.classList.add('hidden')
      }
    }
  }

  /**
   * 格式化文件大小
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes'
    
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * 获取当前文件
   */
  getCurrentFile() {
    return this.currentFile
  }

  /**
   * 设置选项
   */
  setOptions(newOptions) {
    this.options = { ...this.options, ...newOptions }
  }

  /**
   * 销毁组件
   */
  destroy() {
    // 移除事件监听器
    // 注意：这里应该移除所有添加的事件监听器
    // 为了简化，这里只是重置状态
    this.reset()
  }
}