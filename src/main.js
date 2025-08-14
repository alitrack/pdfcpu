// 应用入口文件
import './styles/main.css'
import { AppController } from './js/AppController.js'
import { PdfProcessingService } from './js/services/PdfProcessingService.js'

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
  const app = new AppController()
  app.initialize()
  
  // 添加测试功能
  const testBtn = document.getElementById('test-pdf-service')
  if (testBtn) {
    testBtn.addEventListener('click', async () => {
      console.log('开始测试 PDF 服务...')
      
      const service = new PdfProcessingService()
      
      try {
        // 测试初始化
        console.log('测试初始化...')
        const initResult = await service.initialize()
        console.log('初始化结果:', initResult)
        console.log('服务状态:', service.getStatus())
        
        // 创建测试 PDF 缓冲区
        const testBuffer = new ArrayBuffer(1000)
        const view = new Uint8Array(testBuffer)
        view.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]) // %PDF-1.4
        
        // 测试 PDF 信息读取
        console.log('测试 PDF 信息读取...')
        const info = await service.readPdfInfo(testBuffer)
        console.log('PDF 信息:', info)
        
        // 测试加密
        console.log('测试加密...')
        const encryptedBuffer = await service.encryptPdf(testBuffer, 'test123', (progress) => {
          console.log('加密进度:', progress + '%')
        })
        console.log('加密成功，大小:', encryptedBuffer.byteLength)
        
        alert('PDF 服务测试成功！查看控制台了解详细信息。')
        
      } catch (error) {
        console.error('测试失败:', error)
        alert('PDF 服务测试失败: ' + error.message)
      } finally {
        service.cleanup()
      }
    })
  }
})