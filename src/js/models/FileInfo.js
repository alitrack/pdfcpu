/**
 * 文件信息数据模型
 */
export class FileInfo {
  constructor(file) {
    this.name = file.name || ''
    this.size = file.size || 0
    this.type = file.type || ''
    this.lastModified = file.lastModified || Date.now()
    this.isEncrypted = false // 需要通过检测确定
  }

  /**
   * 从 File 对象创建 FileInfo 实例
   * @param {File} file - 浏览器 File 对象
   * @returns {FileInfo} FileInfo 实例
   */
  static fromFile(file) {
    return new FileInfo(file)
  }

  /**
   * 验证文件是否为有效的 PDF 文件
   * @returns {boolean} 是否为有效的 PDF 文件
   */
  isValidPdf() {
    return this.type === 'application/pdf' || this.name.toLowerCase().endsWith('.pdf')
  }

  /**
   * 检查文件大小是否在允许范围内
   * @param {number} maxSize - 最大文件大小（字节），默认 200MB
   * @returns {boolean} 文件大小是否合法
   */
  isValidSize(maxSize = 200 * 1024 * 1024) {
    return this.size > 0 && this.size <= maxSize
  }

  /**
   * 格式化文件大小为人类可读的字符串
   * @returns {string} 格式化后的文件大小
   */
  getFormattedSize() {
    if (this.size === 0) return '0 Bytes'
    
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(this.size) / Math.log(k))
    
    return parseFloat((this.size / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * 格式化最后修改时间
   * @returns {string} 格式化后的时间字符串
   */
  getFormattedDate() {
    return new Date(this.lastModified).toLocaleString('zh-CN')
  }

  /**
   * 获取文件扩展名
   * @returns {string} 文件扩展名（小写）
   */
  getExtension() {
    const parts = this.name.split('.')
    return parts.length > 1 ? parts.pop().toLowerCase() : ''
  }

  /**
   * 获取不带扩展名的文件名
   * @returns {string} 不带扩展名的文件名
   */
  getBaseName() {
    const parts = this.name.split('.')
    return parts.length > 1 ? parts.slice(0, -1).join('.') : this.name
  }

  /**
   * 生成加密后的文件名
   * @returns {string} 加密后的文件名
   */
  getEncryptedFileName() {
    const baseName = this.getBaseName()
    const extension = this.getExtension()
    return `${baseName}_encrypted.${extension}`
  }

  /**
   * 生成解密后的文件名
   * @returns {string} 解密后的文件名
   */
  getDecryptedFileName() {
    const baseName = this.getBaseName()
    const extension = this.getExtension()
    
    // 如果文件名已经包含 _encrypted，则移除它
    const cleanBaseName = baseName.replace(/_encrypted$/, '')
    return `${cleanBaseName}_decrypted.${extension}`
  }

  /**
   * 验证文件信息的完整性
   * @returns {Object} 验证结果
   */
  validate() {
    const errors = []
    
    if (!this.name) {
      errors.push('文件名不能为空')
    }
    
    if (!this.isValidPdf()) {
      errors.push('文件必须是 PDF 格式')
    }
    
    if (!this.isValidSize()) {
      errors.push('文件大小不能超过 50MB')
    }
    
    if (this.size === 0) {
      errors.push('文件不能为空')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 转换为普通对象
   * @returns {Object} 普通对象表示
   */
  toObject() {
    return {
      name: this.name,
      size: this.size,
      type: this.type,
      lastModified: this.lastModified,
      isEncrypted: this.isEncrypted,
      formattedSize: this.getFormattedSize(),
      formattedDate: this.getFormattedDate(),
      extension: this.getExtension(),
      baseName: this.getBaseName()
    }
  }

  /**
   * 转换为 JSON 字符串
   * @returns {string} JSON 字符串
   */
  toJSON() {
    return JSON.stringify(this.toObject())
  }

  /**
   * 从普通对象创建 FileInfo 实例
   * @param {Object} obj - 普通对象
   * @returns {FileInfo} FileInfo 实例
   */
  static fromObject(obj) {
    const fileInfo = new FileInfo({
      name: obj.name || '',
      size: obj.size || 0,
      type: obj.type || '',
      lastModified: obj.lastModified || Date.now()
    })
    fileInfo.isEncrypted = obj.isEncrypted || false
    return fileInfo
  }

  /**
   * 从 JSON 字符串创建 FileInfo 实例
   * @param {string} json - JSON 字符串
   * @returns {FileInfo} FileInfo 实例
   */
  static fromJSON(json) {
    try {
      const obj = JSON.parse(json)
      return FileInfo.fromObject(obj)
    } catch (error) {
      throw new Error('无效的 JSON 格式')
    }
  }
}