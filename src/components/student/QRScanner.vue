<template>
  <div class="qr-scanner">
    <!-- 摄像头区域 -->
    <div class="camera-container">
      <video
        ref="video"
        class="camera-video"
        :style="{ transform: flipStyle }"
        autoplay
        playsinline
      ></video>
      
      <!-- 扫码框 -->
      <div class="scan-frame">
        <div class="frame-border"></div>
        <div class="scan-line" :style="scanLineStyle"></div>
      </div>
    </div>

    <!-- 控制按钮 -->
    <div class="controls">
      <button 
        class="btn btn-primary"
        @click="toggleCamera"
      >
        {{ isCameraActive ? '关闭摄像头' : '开启摄像头' }}
      </button>
      
      <button 
        class="btn btn-secondary"
        @click="switchCamera"
        v-if="hasMultipleCameras"
      >
        切换摄像头
      </button>
      
      <button 
        class="btn btn-success"
        @click="captureImage"
        :disabled="!isCameraActive"
      >
        拍照识别
      </button>
    </div>

    <!-- 扫描结果 -->
    <div v-if="scanResult" class="result">
      <h3>扫描结果：</h3>
      <p>{{ scanResult }}</p>
      <button class="btn btn-copy" @click="copyResult">复制结果</button>
    </div>

    <!-- 提示信息 -->
    <div v-if="!isCameraActive" class="instructions">
      <p>请点击"开启摄像头"按钮开始扫描二维码</p>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="error">
      {{ error }}
    </div>
  </div>
</template>

<script>
// 使用 jsQR 进行二维码识别
import jsQR from 'jsqr'

export default {
  name: 'QRScanner',
  data() {
    return {
      video: null,
      stream: null,
      canvas: null,
      context: null,
      isCameraActive: false,
      isScanning: false,
      scanResult: null,
      error: null,
      devices: [],
      currentDeviceId: null,
      frontCamera: false,
      scanLinePosition: 0,
      scanDirection: 1
    }
  },
  computed: {
    flipStyle() {
      return this.frontCamera ? 'scaleX(-1)' : 'scaleX(1)'
    },
    hasMultipleCameras() {
      return this.devices.length > 1
    },
    scanLineStyle() {
      return {
        top: `${this.scanLinePosition}%`,
        animation: this.isCameraActive ? 'scan 2s linear infinite' : 'none'
      }
    }
  },
  mounted() {
    this.initCanvas()
    this.getCameraDevices()
    this.toggleCamera()
  },
  beforeDestroy() {
    this.stopCamera()
  },
  methods: {
    // 初始化画布
    initCanvas() {
      this.canvas = document.createElement('canvas')
      this.context = this.canvas.getContext('2d')
    },

    // 获取摄像头设备
    async getCameraDevices() {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices()
        this.devices = devices.filter(device => device.kind === 'videoinput')
      } catch (err) {
        console.error('获取摄像头设备失败:', err)
      }
    },

    // 开启摄像头
    async startCamera(constraints = null) {
      try {
        if (!constraints) {
          constraints = {
            video: {
              facingMode: this.frontCamera ? 'user' : 'environment',
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          }
        }

        this.stream = await navigator.mediaDevices.getUserMedia(constraints)
        this.video = this.$refs.video
        
        if ('srcObject' in this.video) {
          this.video.srcObject = this.stream
        } else {
          this.video.src = window.URL.createObjectURL(this.stream)
        }

        await this.video.play()
        this.isCameraActive = true
        this.startScanning()
        this.error = null
        
        // 更新当前设备ID
        const videoTrack = this.stream.getVideoTracks()[0]
        this.currentDeviceId = videoTrack.getSettings().deviceId
        
      } catch (err) {
        this.handleCameraError(err)
      }
    },

    // 停止摄像头
    stopCamera() {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop())
        this.stream = null
      }
      this.isCameraActive = false
      this.isScanning = false
    },

    // 切换摄像头
    toggleCamera() {
      if (this.isCameraActive) {
        this.stopCamera()
      } else {
        this.startCamera()
      }
    },

    // 切换前后摄像头
    async switchCamera() {
      this.frontCamera = !this.frontCamera
      this.stopCamera()
      
      setTimeout(() => {
        this.startCamera()
      }, 100)
    },

    // 开始扫描
    startScanning() {
      this.isScanning = true
      this.scan()
    },

    // 扫描二维码
    async scan() {
      if (!this.isScanning || !this.isCameraActive) return

      try {
        // 设置画布尺寸
        this.canvas.width = this.video.videoWidth
        this.canvas.height = this.video.videoHeight
        
        // 绘制视频帧到画布
        this.context.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height)
        
        // 获取图像数据
        const imageData = this.context.getImageData(0, 0, this.canvas.width, this.canvas.height)
        
        // 使用 jsQR 识别二维码
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        })

        // 扫描线动画
        this.animateScanLine()

        if (code) {
          this.onScanSuccess(code.data)
        } else {
          // 继续扫描
          requestAnimationFrame(() => this.scan())
        }
      } catch (err) {
        console.error('扫描失败:', err)
        requestAnimationFrame(() => this.scan())
      }
    },

    // 扫描成功处理
    onScanSuccess(data) {
      if (data && data.trim() !== ''){
        this.scanResult = data
        this.$emit('scan-success', data)
        this.playBeepSound()
        window.location.href = data
        return
      }
    },

    // 拍照识别
    captureImage() {
      if (!this.isCameraActive) return

      this.context.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height)
      const imageData = this.context.getImageData(0, 0, this.canvas.width, this.canvas.height)
      
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      })

      if (code) {
        this.onScanSuccess(code.data)
      } else {
        this.error = '未检测到二维码，请调整位置重试'
        setTimeout(() => {
          this.error = null
        }, 3000)
      }
    },

    // 扫描线动画
    animateScanLine() {
      this.scanLinePosition += this.scanDirection * 2
      
      if (this.scanLinePosition >= 100) {
        this.scanDirection = -1
      } else if (this.scanLinePosition <= 0) {
        this.scanDirection = 1
      }
    },

    // 播放提示音
    playBeepSound() {
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)()
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()
        
        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)
        
        oscillator.frequency.value = 1000
        oscillator.type = 'sine'
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
        
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.5)
      } catch (e) {
        console.log('音频播放失败，可能是静音模式')
      }
    },

    // 复制结果
    copyResult() {
      navigator.clipboard.writeText(this.scanResult)
        .then(() => {
          alert('结果已复制到剪贴板')
        })
        .catch(err => {
          console.error('复制失败:', err)
        })
    },

    // 处理摄像头错误
    handleCameraError(err) {
      console.error('摄像头错误:', err)
      this.error = this.getErrorMessage(err)
      
      if (err.name === 'NotAllowedError') {
        this.error = '请允许摄像头权限，然后刷新页面重试'
      } else if (err.name === 'NotFoundError') {
        this.error = '未找到摄像头设备'
      } else if (err.name === 'NotReadableError') {
        this.error = '摄像头被其他应用占用'
      }
    },

    getErrorMessage(err) {
      if (err.name === 'NotAllowedError') return '用户拒绝了摄像头权限'
      if (err.name === 'NotFoundError') return '未找到摄像头设备'
      if (err.name === 'NotReadableError') return '摄像头无法访问'
      if (err.name === 'OverconstrainedError') return '摄像头配置不符合要求'
      if (err.name === 'SecurityError') return '需要在HTTPS或localhost环境下使用'
      return '摄像头访问失败，请检查权限'
    }
  }
}
</script>

<style scoped>
.qr-scanner {
  max-width: 100%;
  margin: 0 auto;
  text-align: center;
}

.camera-container {
  position: relative;
  width: 100%;
  max-width: 500px;
  height: 400px;
  margin: 0 auto 20px;
  overflow: hidden;
  border-radius: 10px;
  background: #000;
}

.camera-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.scan-frame {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 250px;
  height: 250px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 0 0 1000px rgba(0, 0, 0, 0.5);
}

.frame-border {
  position: absolute;
  width: 100%;
  height: 100%;
  border: 2px solid #4CAF50;
  box-sizing: border-box;
}

.scan-line {
  position: absolute;
  left: 0;
  width: 100%;
  height: 2px;
  background: linear-gradient(90deg, 
    transparent 0%, 
    #4CAF50 50%, 
    transparent 100%);
  box-shadow: 0 0 10px #4CAF50;
}

@keyframes scan {
  0% { top: 0%; }
  100% { top: 100%; }
}

.controls {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin: 20px 0;
  flex-wrap: wrap;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-primary {
  background: #4CAF50;
  color: white;
}

.btn-secondary {
  background: #2196F3;
  color: white;
}

.btn-success {
  background: #FF9800;
  color: white;
}

.btn:disabled {
  background: #cccccc;
  cursor: not-allowed;
}

.btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-2px);
}

.result {
  margin: 20px auto;
  padding: 15px;
  max-width: 500px;
  background: #f5f5f5;
  border-radius: 5px;
  word-break: break-all;
}

.btn-copy {
  background: #673AB7;
  color: white;
  margin-top: 10px;
}

.instructions, .error {
  padding: 15px;
  margin: 20px auto;
  max-width: 500px;
  border-radius: 5px;
}

.instructions {
  background: #e3f2fd;
  color: #1565c0;
}

.error {
  background: #ffebee;
  color: #c62828;
}

@media (max-width: 768px) {
  .camera-container {
    height: 300px;
  }
  
  .scan-frame {
    width: 220px;
    height: 220px;
  }
  
  .controls {
    flex-direction: column;
    align-items: center;
  }
  
  .btn {
    width: 200px;
  }
}
</style>