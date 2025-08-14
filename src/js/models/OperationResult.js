/**
 * 操作结果数据模型
 */
export class OperationResult {
  constructor(options = {}) {
    this.success = options.success || false
    this.data = options.data || null           // ArrayBuffer (处理后的文件)
    this.error = options.error || null         // string (错误信息)
    this.originalFilename = options.originalFilename || ''
    this.operation = options.operation || ''   // 'encrypt' | 'decrypt'
    this.timestamp = options.timestamp || Date.now()
    this.processingTime = options.processingTime || 0 // 处理耗时（毫秒）
    this.fileSize = options.fileSize || 0      // 处理后文件大小
  }

  /**
   * 创建成功的操作结果
   * @param {Object} options - 选项
   * @returns {OperationResult} 操作结果实例
   */
  static success(options = {}) {
    return new OperationResult({
      ...options,
      success: true,
      error: null
    })
  }

  /**
   * 创建失败的操作结果
   * @param {string} error - 错误信息
   * @param {Object} options - 其他选项
   * @returns {OperationResult} 操作结果实例
   */
  static failure(error, options = {}) {
    return new OperationResult({
      ...options,
      success: false,
      error,
      data: null
    })
  }

  /**
   * 创建加密成功的结果
   * @param {ArrayBuffer} data - 加密后的文件数据
   * @param {string} originalFilename - 原始文件名
   * @param {number} processingTime - 处理耗时
   * @returns {OperationResult} 操作结果实例
   */
  static encryptSuccess(data, originalFilename, processingTime = 0) {
    return OperationResult.success({
      data,
      originalFilename,
      operation: 'encrypt',
      processingTime,
      fileSize: data.byteLength
    })
  }

  /**
   * 创建解密成功的结果
   * @param {ArrayBuffer} data - 解密后的文件数据
   * @param {string} originalFilename - 原始文件名
   * @param {number} processingTime - 处理耗时
   * @returns {OperationResult} 操作结果实例
   */
  static decryptSuccess(data, originalFilename, processingTime = 0) {
    return OperationResult.success({
      data,
      originalFilename,
      operation: 'decrypt',
      processingTime,
      fileSize: data.byteLength
    })
  }

  /**
   * 创建加密失败的结果
   * @param {string} error - 错误信息
   * @param {string} originalFilename - 原始文件名
   * @returns {OperationResult} 操作结果实例
   */
  static encryptFailure(error, originalFilename = '') {
    return OperationResult.failure(error, {
      originalFilename,
      operation: 'encrypt'
    })
  }

  /**
   * 创建解密失败的结果
   * @param {string} error - 错误信息
   * @param {string} originalFilename - 原始文件名
   * @returns {OperationResult} 操作结果实例
   */
  static decryptFailure(error, originalFilename = '') {
    return OperationResult.failure(error, {
      originalFilename,
      operation: 'decrypt'
    })
  }

  /**
   * 检查操作是否成功
   * @returns {boolean} 是否成功
   */
  isSuccess() {
    return this.success
  }

  /**
   * 检查操作是否失败
   * @returns {boolean} 是否失败
   */
  isFailure() {
    return !this.success
  }

  /**
   * 检查是否有数据
   * @returns {boolean} 是否有数据
   */
  hasData() {
    return this.data !== null && this.data instanceof ArrayBuffer && this.data.byteLength > 0
  }

  /**
   * 获取操作类型的中文描述
   * @returns {string} 操作类型描述
   */
  getOperationDescription() {
    switch (this.operation) {
      case 'encrypt':
        return '加密'
      case 'decrypt':
        return '解密'
      default:
        return '未知操作'
    }
  }

  /**
   * 获取建议的输出文件名
   * @returns {string} 建议的文件名
   */
  getSuggestedFilename() {
    if (!this.originalFilename) {
      return this.operation === 'encrypt' ? 'encrypted.pdf' : 'decrypted.pdf'
    }

    const parts = this.originalFilename.split('.')
    const extension = parts.length > 1 ? parts.pop() : 'pdf'
    const baseName = parts.join('.')

    switch (this.operation) {
      case 'encrypt':
        return `${baseName}_encrypted.${extension}`
      case 'decrypt':
        // 如果原文件名包含 _encrypted，则移除它
        const cleanBaseName = baseName.replace(/_encrypted$/, '')
        return `${cleanBaseName}_decrypted.${extension}`
      default:
        return `${baseName}_processed.${extension}`
    }
  }

  /**
   * 格式化文件大小
   * @returns {string} 格式化后的文件大小
   */
  getFormattedFileSize() {
    if (this.fileSize === 0) return '0 Bytes'
    
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(this.fileSize) / Math.log(k))
    
    return parseFloat((this.fileSize / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * 格式化处理时间
   * @returns {string} 格式化后的处理时间
   */
  getFormattedProcessingTime() {
    if (this.processingTime < 1000) {
      return `${this.processingTime}ms`
    } else {
      return `${(this.processingTime / 1000).toFixed(1)}s`
    }
  }

  /**
   * 格式化时间戳
   * @returns {string} 格式化后的时间字符串
   */
  getFormattedTimestamp() {
    return new Date(this.timestamp).toLocaleString('zh-CN')
  }

  /**
   * 获取成功消息
   * @returns {string} 成功消息
   */
  getSuccessMessage() {
    if (!this.success) return ''
    
    const operation = this.getOperationDescription()
    const size = this.getFormattedFileSize()
    const time = this.getFormattedProcessingTime()
    
    return `${operation}成功！文件大小: ${size}，耗时: ${time}`
  }

  /**
   * 获取错误消息
   * @returns {string} 错误消息
   */
  getErrorMessage() {
    if (this.success) return ''
    
    const operation = this.getOperationDescription()
    return `${operation}失败: ${this.error || '未知错误'}`
  }

  /**
   * 转换为普通对象
   * @returns {Object} 普通对象表示
   */
  toObject() {
    return {
      success: this.success,
      error: this.error,
      originalFilename: this.originalFilename,
      operation: this.operation,
      timestamp: this.timestamp,
      processingTime: this.processingTime,
      fileSize: this.fileSize,
      hasData: this.hasData(),
      suggestedFilename: this.getSuggestedFilename(),
      formattedFileSize: this.getFormattedFileSize(),
      formattedProcessingTime: this.getFormattedProcessingTime(),
      formattedTimestamp: this.getFormattedTimestamp()
    }
  }

  /**
   * 转换为 JSON 字符串（不包含二进制数据）
   * @returns {string} JSON 字符串
   */
  toJSON() {
    const obj = this.toObject()
    // 移除二进制数据，因为无法序列化
    delete obj.data
    return JSON.stringify(obj)
  }

  /**
   * 清理数据（释放内存）
   */
  cleanup() {
    this.data = null
  }

  /**
   * 验证结果的完整性
   * @returns {Object} 验证结果
   */
  validate() {
    const errors = []
    
    if (this.success && !this.hasData()) {
      errors.push('成功的操作必须包含数据')
    }
    
    if (!this.success && !this.error) {
      errors.push('失败的操作必须包含错误信息')
    }
    
    if (!['encrypt', 'decrypt'].includes(this.operation)) {
      errors.push('操作类型必须是 encrypt 或 decrypt')
    }
    
    if (this.processingTime < 0) {
      errors.push('处理时间不能为负数')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
}