<template>
  <div class="scan-page">
    <!-- 顶部导航栏 -->
    <van-nav-bar
      title="扫码答题"
      left-text="返回"
      left-arrow
      @click-left="$router.go(-1)"
      class="app-nav-bar"
    />
    
    <div class="content-container">
      <!-- 页面标题 -->
      <div class="page-header">
        <van-icon name="scan" size="40px" color="#3498db" />
        <h2>二维码扫描</h2>
        <p>将二维码放入框内，即可自动扫描</p>
      </div>
      
      <!-- 二维码扫描区域 -->
      <div class="scanner-container">
        <QRScanner 
          @scan-success="handleScanSuccess"
          ref="qrScanner"
        />
      </div>
      
      <!-- 使用提示 -->
      <div class="scan-tips">
        <h3>使用提示：</h3>
        <ul>
          <li>确保二维码清晰可见，光线充足</li>
          <li>保持手机稳定，避免抖动</li>
          <li>扫描结果可直接点击链接打开网页</li>
          <li>扫描记录最多保存10条（仅存在本机）</li>
        </ul>
      </div>
      
      <!-- 扫描结果展示 -->
      <div v-if="lastScanned" class="scan-result">
        <div class="result-header">
          <van-icon name="passed" size="20px" color="#2ecc71" />
          <h3>扫描成功</h3>
        </div>
        <div class="result-content">
          <p class="result-label">扫描结果：</p>
          <div class="result-data">{{ lastScanned }}</div>
          
          <!-- 结果操作按钮 -->
          <div class="result-actions">
            <van-button 
              v-if="lastScanned.startsWith('http')"
              round 
              type="primary" 
              size="small"
              @click="openLink"
              class="result-btn"
            >
              打开链接
            </van-button>
            <van-button 
              round 
              type="default" 
              size="small"
              @click="copyResult"
              class="result-btn"
            >
              复制结果
            </van-button>
          </div>
        </div>
      </div>
      
      <!-- 扫描历史记录 -->
      <div v-if="scanHistory.length > 0" class="history-section">
        <div class="history-header">
          <van-icon name="clock-o" size="20px" color="#3498db" />
          <h3>最近扫描记录</h3>
        </div>
        
        <div class="history-list">
          <div 
            v-for="(item, index) in scanHistory" 
            :key="index"
            class="history-item"
            @click="selectHistoryItem(item)"
          >
            <div class="history-item-icon">
              <van-icon 
                :name="item.data.startsWith('http') ? 'link-o' : 'qr'" 
                size="16px" 
                color="#7f8c8d" 
              />
            </div>
            <div class="history-item-content">
              <div class="history-item-data">{{ formatData(item.data) }}</div>
              <div class="history-item-time">{{ item.time }}</div>
            </div>
            <div class="history-item-actions">
              <van-icon 
                v-if="item.data.startsWith('http')"
                name="arrow" 
                size="16px" 
                color="#3498db"
                @click.stop="openHistoryLink(item.data)"
              />
            </div>
          </div>
        </div>
      </div>
      
      <!-- 操作按钮 -->
      <div class="action-buttons">
        <van-button 
          round 
          type="primary" 
          block
          @click="resetScanner"
          :loading="loading"
          loading-text="重新扫描..."
          class="reset-btn"
        >
          <van-icon name="replay" size="18px" /> 重新扫描
        </van-button>
        
        <van-button 
          round 
          type="default" 
          block
          @click="clearHistory"
          v-if="scanHistory.length > 0"
          class="clear-btn"
        >
          <van-icon name="delete-o" size="18px" /> 清空记录
        </van-button>
      </div>
    </div>
  </div>
</template>

<script>
import QRScanner from '@/components/student/QRScanner.vue'
import { NavBar, Icon, Button, Toast, Dialog } from 'vant'

export default {
  name: 'ScanPage',
  components: {
    QRScanner,
    [NavBar.name]: NavBar,
    [Icon.name]: Icon,
    [Button.name]: Button
  },
  data() {
    return {
      lastScanned: null,
      scanHistory: [],
      loading: false
    }
  },
  created() {
    window.scrollTo(0, 0)
    // 加载历史记录
    this.loadHistory()
  },
  methods: {
    handleScanSuccess(data) {
      this.lastScanned = data
      
      // 添加到历史记录
      this.scanHistory.unshift({
        time: new Date().toLocaleString(),
        data: data
      })
      
      // 限制历史记录数量
      if (this.scanHistory.length > 10) {
        this.scanHistory = this.scanHistory.slice(0, 10)
      }
      
      // 保存到本地存储
      this.saveHistory()
      
      // 处理扫码结果
      this.processScanResult(data)
      
      // 播放成功音效（可选）
      this.playSuccessSound()
    },
    
    processScanResult(data) {
      // 判断是否为URL
      if (data.startsWith('http')) {
        // 延迟一点显示，让用户看到扫描结果
        setTimeout(() => {
          Dialog.confirm({
            title: '检测到链接',
            message: `是否打开链接？\n${data.substring(0, 50)}${data.length > 50 ? '...' : ''}`,
            confirmButtonText: '打开',
            cancelButtonText: '取消'
          }).then(() => {
            window.open(data, '_blank')
          }).catch(() => {
            // 取消操作
          })
        }, 500)
      } else {
        Toast.success({
          message: '扫描成功',
          duration: 1500
        })
      }
    },
    
    openLink() {
      if (this.lastScanned && this.lastScanned.startsWith('http')) {
        window.open(this.lastScanned, '_blank')
      }
    },
    
    copyResult() {
      if (!this.lastScanned) return
      
      // 使用Clipboard API复制文本
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(this.lastScanned)
          .then(() => {
            Toast.success('已复制到剪贴板')
          })
          .catch(err => {
            console.error('复制失败: ', err)
            this.fallbackCopyTextToClipboard(this.lastScanned)
          })
      } else {
        this.fallbackCopyTextToClipboard(this.lastScanned)
      }
    },
    
    fallbackCopyTextToClipboard(text) {
      const textArea = document.createElement('textarea')
      textArea.value = text
      textArea.style.position = 'fixed'
      textArea.style.opacity = 0
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()
      
      try {
        const successful = document.execCommand('copy')
        if (successful) {
          Toast.success('已复制到剪贴板')
        } else {
          Toast.fail('复制失败')
        }
      } catch (err) {
        console.error('复制失败: ', err)
        Toast.fail('复制失败')
      }
      
      document.body.removeChild(textArea)
    },
    
    resetScanner() {
      this.loading = true
      this.lastScanned = null
      
      // 模拟重新扫描的加载效果
      setTimeout(() => {
        this.loading = false
        // 调用子组件的重新开始方法
        if (this.$refs.qrScanner && this.$refs.qrScanner.startCamera) {
          this.$refs.qrScanner.startCamera()
        }
        
        Toast({
          message: '已重置扫描器',
          duration: 1000
        })
      }, 800)
    },
    
    clearHistory() {
      Dialog.confirm({
        title: '清空记录',
        message: '确定要清空所有扫描记录吗？',
        confirmButtonText: '清空',
        cancelButtonText: '取消',
        confirmButtonColor: '#e74c3c'
      }).then(() => {
        this.scanHistory = []
        this.saveHistory()
        Toast.success('记录已清空')
      }).catch(() => {
        // 取消操作
      })
    },
    
    selectHistoryItem(item) {
      this.lastScanned = item.data
      // 可以在这里滚动到结果展示区域
      const resultElement = document.querySelector('.scan-result')
      if (resultElement) {
        resultElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    },
    
    openHistoryLink(link) {
      if (link && link.startsWith('http')) {
        window.open(link, '_blank')
      }
    },
    
    formatData(data) {
      if (data.length > 40) {
        return data.substring(0, 40) + '...'
      }
      return data
    },
    
    saveHistory() {
      try {
        localStorage.setItem('scanHistory', JSON.stringify(this.scanHistory))
      } catch (e) {
        console.error('保存历史记录失败:', e)
      }
    },
    
    loadHistory() {
      try {
        const history = localStorage.getItem('scanHistory')
        if (history) {
          this.scanHistory = JSON.parse(history)
        }
      } catch (e) {
        console.error('加载历史记录失败:', e)
      }
    },
    
    playSuccessSound() {
      // 如果需要，可以添加扫描成功的音效
      // 这里使用简单的beep音
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)()
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()
        
        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)
        
        oscillator.frequency.value = 800
        oscillator.type = 'sine'
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2)
        
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.2)
      } catch (e) {
        console.log('音效播放失败或浏览器不支持')
      }
    }
  }
}
</script>

<style scoped>
.scan-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4edf9 100%);
  min-height: 100vh;
  padding-top: 46px;
}

/* 顶部导航栏 */
.app-nav-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  background: linear-gradient(135deg, #3498db 0%, #2ecc71 100%);
  z-index: 1000;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.app-nav-bar /deep/ .van-nav-bar__title,
.app-nav-bar /deep/ .van-nav-bar__text,
.app-nav-bar /deep/ .van-icon {
  color: white !important;
}

/* 内容容器 */
.content-container {
  padding: 16px;
  max-width: 600px;
  margin: 0 auto;
}

/* 页面标题 */
.page-header {
  text-align: center;
  margin: 20px 0 30px;
}

.page-header h2 {
  margin: 10px 0 6px;
  color: #2c3e50;
  font-size: 23px;
  font-weight: 600;
}

.page-header p {
  margin: 0;
  color: #7f8c8d;
  font-size: 14px;
}

/* 扫描容器 */
.scanner-container {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  position: relative;
  overflow: hidden;
  min-height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 使用提示 */
.scan-tips {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.scan-tips h3 {
  margin: 0 0 12px;
  color: #2c3e50;
  font-size: 18px;
  font-weight: 500;
}

.scan-tips ul {
  margin: 0;
  padding-left: 20px;
}

.scan-tips li {
  margin-bottom: 8px;
  color: #7f8c8d;
  font-size: 14px;
  line-height: 1.5;
}

.scan-tips li:last-child {
  margin-bottom: 0;
}

/* 扫描结果 */
.scan-result {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.result-header {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.result-header h3 {
  margin: 0 0 0 8px;
  color: #2c3e50;
  font-size: 18px;
  font-weight: 600;
}

.result-content {
  padding: 0 4px;
}

.result-label {
  margin: 0 0 8px 0;
  color: #7f8c8d;
  font-size: 14px;
  font-weight: 500;
}

.result-data {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
  word-break: break-all;
  color: #2c3e50;
  font-size: 15px;
  line-height: 1.5;
  border: 1px solid #e9ecef;
}

.result-actions {
  display: flex;
  gap: 10px;
}

.result-btn {
  flex: 1;
}

/* 历史记录 */
.history-section {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.history-header {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.history-header h3 {
  margin: 0 0 0 8px;
  color: #2c3e50;
  font-size: 18px;
  font-weight: 600;
}

.history-list {
  max-height: 300px;
  overflow-y: auto;
}

.history-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
  transition: background 0.2s;
}

.history-item:last-child {
  border-bottom: none;
}

.history-item:hover {
  background: #f8f9fa;
  border-radius: 8px;
  padding-left: 12px;
  padding-right: 12px;
  margin: 0 -12px;
}

.history-item-icon {
  width: 36px;
  height: 36px;
  background: #f0f7ff;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  flex-shrink: 0;
}

.history-item-content {
  flex: 1;
  min-width: 0;
}

.history-item-data {
  color: #2c3e50;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-item-time {
  color: #95a5a6;
  font-size: 12px;
}

.history-item-actions {
  display: flex;
  align-items: center;
  margin-left: 8px;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.reset-btn {
  background: linear-gradient(135deg, #3498db, #2ecc71);
  border: none;
  box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3);
  height: 50px;
  font-size: 16px;
  font-weight: 600;
}

.reset-btn .van-icon {
  margin-right: 6px;
  vertical-align: -2px;
}

.clear-btn {
  height: 50px;
  font-size: 16px;
  font-weight: 500;
  border: 1px solid #e0e0e0;
}

.clear-btn .van-icon {
  margin-right: 6px;
  vertical-align: -2px;
}

/* 响应式调整 */
@media (max-width: 480px) {
  .page-header h2 {
    font-size: 19px;
  }
  
  .scanner-container {
    padding: 16px;
    min-height: 280px;
  }
  
  .reset-btn,
  .clear-btn {
    height: 46px;
    font-size: 15px;
  }
}

/* 覆盖QRScanner组件的一些样式 */
.scanner-container /deep/ .qr-scanner {
  width: 95%;
  max-width: 450px;
  margin: 0 auto;
}

.scanner-container /deep/ .camera-container {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.scanner-container /deep/ .scan-frame {
  border: 2px solid rgba(52, 152, 219, 0.5);
  box-shadow: 0 0 0 1000px rgba(0, 0, 0, 0.4);
}

.scanner-container /deep/ .frame-border {
  border: 2px solid #3498db;
}

.scanner-container /deep/ .scan-line {
  background: linear-gradient(90deg, transparent, #3498db, transparent);
  box-shadow: 0 0 10px #3498db;
}

.scanner-container /deep/ .controls {
  margin-top: 20px;
}

.scanner-container /deep/ .btn-primary {
  background: linear-gradient(135deg, #3498db, #2ecc71);
  border: none;
  border-radius: 25px;
  padding: 10px 20px;
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.scanner-container /deep/ .btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3);
}

.scanner-container /deep/ .btn-secondary {
  background: #f0f7ff;
  border: 1px solid #3498db;
  border-radius: 25px;
  padding: 10px 20px;
  color: #3498db;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.scanner-container /deep/ .btn-success {
  background: #ff9800;
  border: none;
  border-radius: 25px;
  padding: 10px 20px;
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}
</style>