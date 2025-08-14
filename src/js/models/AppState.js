/**
 * 应用状态管理类
 * 使用观察者模式实现状态管理和订阅机制
 */
export class AppState {
  constructor() {
    // 初始状态
    this.state = {
      currentFile: null,        // File object
      currentFileBuffer: null,  // ArrayBuffer
      isProcessing: false,      // boolean
      currentOperation: null,   // 'encrypt' | 'decrypt' | null
      error: null,             // Error object or null
      pdfcpuReady: false,      // boolean
      progress: 0,             // number (0-100)
      result: null             // OperationResult object
    }

    // 订阅者列表
    this.subscribers = new Map()
    this.nextId = 0
  }

  /**
   * 获取当前状态
   * @returns {Object} 当前状态的副本
   */
  getState() {
    return { ...this.state }
  }

  /**
   * 获取特定状态属性
   * @param {string} key - 状态属性名
   * @returns {*} 状态属性值
   */
  get(key) {
    return this.state[key]
  }

  /**
   * 更新状态
   * @param {Object} updates - 要更新的状态属性
   */
  setState(updates) {
    const prevState = { ...this.state }
    
    // 更新状态
    this.state = {
      ...this.state,
      ...updates
    }

    // 通知所有订阅者
    this.notifySubscribers(prevState, this.state)
  }

  /**
   * 订阅状态变化
   * @param {Function} callback - 状态变化时的回调函数
   * @param {Array} keys - 要监听的状态属性名数组，如果为空则监听所有变化
   * @returns {number} 订阅ID，用于取消订阅
   */
  subscribe(callback, keys = []) {
    const id = this.nextId++
    this.subscribers.set(id, {
      callback,
      keys: new Set(keys)
    })
    return id
  }

  /**
   * 取消订阅
   * @param {number} id - 订阅ID
   */
  unsubscribe(id) {
    this.subscribers.delete(id)
  }

  /**
   * 通知所有订阅者
   * @param {Object} prevState - 之前的状态
   * @param {Object} newState - 新的状态
   */
  notifySubscribers(prevState, newState) {
    // 找出发生变化的属性
    const changedKeys = new Set()
    for (const key in newState) {
      if (prevState[key] !== newState[key]) {
        changedKeys.add(key)
      }
    }

    // 通知相关订阅者
    this.subscribers.forEach(({ callback, keys }) => {
      // 如果没有指定监听的keys，或者有监听的key发生了变化
      if (keys.size === 0 || [...keys].some(key => changedKeys.has(key))) {
        try {
          callback(newState, prevState, changedKeys)
        } catch (error) {
          console.error('状态订阅者回调执行错误:', error)
        }
      }
    })
  }

  /**
   * 重置状态到初始值
   */
  reset() {
    this.setState({
      currentFile: null,
      currentFileBuffer: null,
      isProcessing: false,
      currentOperation: null,
      error: null,
      pdfcpuReady: false,
      progress: 0,
      result: null
    })
  }

  /**
   * 设置文件
   * @param {File} file - 文件对象
   */
  setFile(file) {
    this.setState({
      currentFile: file,
      error: null
    })
  }

  /**
   * 设置文件缓冲区
   * @param {ArrayBuffer} buffer - 文件缓冲区
   */
  setFileBuffer(buffer) {
    this.setState({
      currentFileBuffer: buffer
    })
  }

  /**
   * 开始处理操作
   * @param {string} operation - 操作类型 ('encrypt' | 'decrypt')
   */
  startProcessing(operation) {
    this.setState({
      isProcessing: true,
      currentOperation: operation,
      progress: 0,
      error: null,
      result: null
    })
  }

  /**
   * 更新处理进度
   * @param {number} progress - 进度百分比 (0-100)
   */
  updateProgress(progress) {
    this.setState({
      progress: Math.max(0, Math.min(100, progress))
    })
  }

  /**
   * 完成处理操作
   * @param {OperationResult} result - 操作结果
   */
  completeProcessing(result) {
    this.setState({
      isProcessing: false,
      progress: 100,
      result,
      error: result.success ? null : new Error(result.error)
    })
  }

  /**
   * 设置错误
   * @param {Error|string} error - 错误对象或错误消息
   */
  setError(error) {
    this.setState({
      error: error instanceof Error ? error : new Error(error),
      isProcessing: false
    })
  }

  /**
   * 清除错误
   */
  clearError() {
    this.setState({
      error: null
    })
  }

  /**
   * 设置 pdfcpu 就绪状态
   * @param {boolean} ready - 是否就绪
   */
  setPdfcpuReady(ready) {
    this.setState({
      pdfcpuReady: ready
    })
  }

  /**
   * 获取状态摘要信息（用于调试）
   * @returns {Object} 状态摘要
   */
  getSummary() {
    return {
      hasFile: !!this.state.currentFile,
      fileName: this.state.currentFile?.name || null,
      isProcessing: this.state.isProcessing,
      operation: this.state.currentOperation,
      progress: this.state.progress,
      hasError: !!this.state.error,
      errorMessage: this.state.error?.message || null,
      pdfcpuReady: this.state.pdfcpuReady,
      hasResult: !!this.state.result
    }
  }
}