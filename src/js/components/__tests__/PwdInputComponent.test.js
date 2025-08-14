/**
 * PwdInputComponent 测试
 */

import { PwdInputComponent } from '../PwdInputComponent.js'

// Mock DOM elements
const mockDOM = () => {
  document.body.innerHTML = `
    <div id="password-section" class="hidden">
      <h3 id="password-title">设置加密参数</h3>
      
      <div class="encryption-options">
        <div class="option-group">
          <input type="radio" name="encryption-mode" value="aes" checked>
          <input type="radio" name="encryption-mode" value="rc4">
        </div>
        <div class="option-group">
          <input type="radio" name="key-length" value="256" checked>
          <input type="radio" name="key-length" value="128">
        </div>
        <div class="option-group">
          <input type="radio" name="permissions" value="none" checked>
          <input type="radio" name="permissions" value="print">
        </div>
      </div>

      <div class="password-group">
        <input type="password" id="owner-password" class="password-input">
        <input type="password" id="owner-password-confirm" class="password-input">
        <div id="owner-password-strength" class="password-strength hidden">
          <div id="owner-strength-fill" class="strength-fill"></div>
          <span id="owner-strength-text" class="strength-text"></span>
        </div>
      </div>

      <div class="password-group">
        <input type="password" id="user-password" class="password-input">
        <input type="password" id="user-password-confirm" class="password-input">
        <div id="user-password-strength" class="password-strength hidden">
          <div id="user-strength-fill" class="strength-fill"></div>
          <span id="user-strength-text" class="strength-text"></span>
        </div>
      </div>

      <button id="confirm-password">确认</button>
      <button id="cancel-password">取消</button>
    </div>
  `
}

describe('PwdInputComponent', () => {
  let component
  let container

  beforeEach(() => {
    mockDOM()
    container = document.getElementById('password-section')
    component = new PwdInputComponent(container)
  })

  afterEach(() => {
    if (component) {
      component.destroy()
    }
    document.body.innerHTML = ''
  })

  test('应该正确初始化组件', () => {
    expect(component).toBeDefined()
    expect(component.currentMode).toBeNull()
  })

  test('应该正确显示加密模式', () => {
    component.show('encrypt')
    
    expect(component.currentMode).toBe('encrypt')
    expect(container.classList.contains('hidden')).toBe(false)
    expect(document.getElementById('password-title').textContent).toBe('设置加密参数')
  })

  test('应该正确显示解密模式', () => {
    component.show('decrypt')
    
    expect(component.currentMode).toBe('decrypt')
    expect(container.classList.contains('hidden')).toBe(false)
    expect(document.getElementById('password-title').textContent).toBe('输入解密密码')
  })

  test('应该正确计算密码强度', () => {
    const weakPassword = component.calculatePasswordStrength('123')
    expect(weakPassword.level).toBe('weak')
    
    const strongPassword = component.calculatePasswordStrength('MyStr0ng!P@ssw0rd')
    expect(strongPassword.level).toBe('strong')
  })

  test('应该正确验证加密输入', () => {
    component.show('encrypt')
    
    // 设置密码
    document.getElementById('owner-password').value = 'password123'
    document.getElementById('owner-password-confirm').value = 'password123'
    
    const validation = component.validateInput()
    expect(validation.valid).toBe(true)
  })

  test('应该检测密码不匹配', () => {
    component.show('encrypt')
    
    // 设置不匹配的密码
    document.getElementById('owner-password').value = 'password123'
    document.getElementById('owner-password-confirm').value = 'different'
    
    const validation = component.validateInput()
    expect(validation.valid).toBe(false)
    expect(validation.message).toContain('不匹配')
  })

  test('应该正确获取加密选项', () => {
    component.show('encrypt')
    
    // 设置密码
    document.getElementById('owner-password').value = 'ownerpass'
    document.getElementById('user-password').value = 'userpass'
    
    const options = component.getEncryptionOptions()
    expect(options).toBeDefined()
    expect(options.ownerPassword).toBe('ownerpass')
    expect(options.userPassword).toBe('userpass')
    expect(options.encryptionMode).toBe('aes')
    expect(options.keyLength).toBe('256')
    expect(options.permissions).toBe('none')
  })

  test('应该正确获取解密密码', () => {
    component.show('decrypt')
    
    document.getElementById('owner-password').value = 'decryptpass'
    
    const password = component.getDecryptionPassword()
    expect(password).toBe('decryptpass')
  })

  test('应该正确重置组件', () => {
    component.show('encrypt')
    
    // 设置一些值
    document.getElementById('owner-password').value = 'test'
    document.getElementById('user-password').value = 'test'
    
    component.reset()
    
    expect(document.getElementById('owner-password').value).toBe('')
    expect(document.getElementById('user-password').value).toBe('')
    expect(component.currentMode).toBeNull()
  })
})