<template>
  <div class="exam-container">
    <!-- 警告弹窗 -->
    <div v-if="showWarning" class="warning-overlay">
      <div class="warning-modal">
        <h3>⚠️ 警告</h3>
        <p>检测到您切换了页面！</p>
        <p>当前已切换 {{ switchCount }} 次</p>
        <p>超过{{ maxSwitchCount }}次将自动提交试卷</p>
        <button @click="closeWarning">确认</button>
      </div>
    </div>

    <!-- 考试内容 -->
    <div class="exam-content">
      <div class="header">
        <h2>在线考试</h2>
        <div class="monitor-info">
          <span>切屏监控: {{ isMonitoring ? '开启' : '关闭' }}</span>
          <span>切屏次数: {{ switchCount }}</span>
          <span>剩余时间: {{ formatTime(remainingTime) }}</span>
        </div>
      </div>

      <div class="question-list">
        <div v-for="(question, index) in questions" :key="question.id" class="question-item">
          <h3>第{{ index + 1 }}题: {{ question.title }}</h3>
          <div v-if="question.type === 'blank'" class="blank-question">
            <p class="question-content">{{ question.content }}</p>
            <div v-for="(blank, bIndex) in question.blanks" :key="bIndex" class="blank-input-group">
              <label>{{ blank.label }}:</label>
              <input
                type="text"
                v-model="answers[question.id][bIndex]"
                :placeholder="blank.placeholder || '请输入答案'"
                class="blank-input"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="footer">
        <button @click="submitExam" :disabled="isSubmitting">
          {{ isSubmitting ? '提交中...' : '提交试卷' }}
        </button>
        <button @click="toggleMonitoring" class="monitor-btn">
          {{ isMonitoring ? '关闭监控' : '开启监控' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ExamPage',
  data() {
    return {
      // 监控状态
      isMonitoring: true,
      switchCount: 0,
      maxSwitchCount: 3,
      showWarning: false,
      
      // 防重复计数标志
      isCounting: false,
      lastSwitchTime: 0,
      debounceTime: 1000, // 1秒内不重复计数
      
      // 考试相关
      questions: [
        { 
          id: 1, 
          type: 'blank',
          title: '填空题', 
          content: '请填写以下空白的答案：',
          blanks: [
            { label: 'Vue.js的创建者是____', placeholder: '请输入创建者姓名' },
            { label: 'Vue的核心特性包括响应式数据和____', placeholder: '请输入核心特性' }
          ]
        },
        { 
          id: 2, 
          type: 'blank',
          title: 'Python相关',
          content: '请回答以下Python相关问题：',
          blanks: [
            { label: 'Python中用于创建虚拟环境的命令是____', placeholder: '请输入命令' },
            { label: 'Django是一个基于____语言的Web框架', placeholder: '请输入编程语言' }
          ]
        },
        { 
          id: 3, 
          type: 'blank',
          title: 'Web开发',
          content: '请填写Web开发相关术语：',
          blanks: [
            { label: 'HTTP协议中，GET和____是常用的请求方法', placeholder: '请输入请求方法' },
            { label: 'CSS中，用于设置元素内边距的属性是____', placeholder: '请输入CSS属性' }
          ]
        }
      ],
      answers: {},
      remainingTime: 30 * 60, // 30分钟
      timer: null,
      isSubmitting: false,
      
      // 浏览器兼容性检测
      visibilityChange: null,
      hidden: null
    };
  },
  
  created() {
    // 初始化答案数据结构
    this.questions.forEach(question => {
      if (question.type === 'blank') {
        this.$set(this.answers, question.id, Array(question.blanks.length).fill(''));
      }
    });
  },
  
  mounted() {
    this.initMonitoring();
    this.startTimer();
  },
  
  beforeDestroy() {
    this.stopMonitoring();
    clearInterval(this.timer);
  },
  
  methods: {
    // 初始化监控
    initMonitoring() {
      // 设置页面可见性API
      if (typeof document.hidden !== "undefined") {
        this.hidden = "hidden";
        this.visibilityChange = "visibilitychange";
      } else if (typeof document.msHidden !== "undefined") {
        this.hidden = "msHidden";
        this.visibilityChange = "msvisibilitychange";
      } else if (typeof document.webkitHidden !== "undefined") {
        this.hidden = "webkitHidden";
        this.visibilityChange = "webkitvisibilitychange";
      }
      
      if (this.visibilityChange) {
        document.addEventListener(this.visibilityChange, this.handleVisibilityChange);
      }
      
      // 监听窗口焦点变化
      window.addEventListener('focus', this.handleFocus);
      window.addEventListener('blur', this.handleBlur);
      
      // 监听页面离开
      window.addEventListener('beforeunload', this.handleBeforeUnload);
      window.addEventListener('pagehide', this.handlePageHide);
      
      // 监听移动端返回按钮
      if ('onpagehide' in window) {
        window.addEventListener('pagehide', this.handleMobileBack);
      }
    },
    
    // 停止监控
    stopMonitoring() {
      if (this.visibilityChange) {
        document.removeEventListener(this.visibilityChange, this.handleVisibilityChange);
      }
      window.removeEventListener('focus', this.handleFocus);
      window.removeEventListener('blur', this.handleBlur);
      window.removeEventListener('beforeunload', this.handleBeforeUnload);
      window.removeEventListener('pagehide', this.handlePageHide);
      window.removeEventListener('pagehide', this.handleMobileBack);
    },
    
    // 页面可见性变化处理
    handleVisibilityChange() {
      if (this.isMonitoring && document[this.hidden]) {
        this.recordSwitch();
      }
    },
    
    // 窗口失焦处理
    handleBlur() {
      if (this.isMonitoring) {
        this.recordSwitch();
      }
    },
    
    // 窗口获得焦点
    handleFocus() {
      // 重置计数标志
      this.isCounting = false;
    },
    
    // 页面离开警告
    handleBeforeUnload(e) {
      if (this.isMonitoring) {
        e.preventDefault();
        e.returnValue = '您确定要离开吗？您的考试可能会被提交。';
        return e.returnValue;
      }
    },
    
    // 页面隐藏
    handlePageHide() {
      if (this.isMonitoring) {
        this.recordSwitch();
      }
    },
    
    // 移动端返回按钮处理
    handleMobileBack() {
      if (this.isMonitoring) {
        this.recordSwitch();
      }
    },
    
    // 记录切屏 - 添加防重复逻辑
    recordSwitch() {
      const now = Date.now();
      
      // 防止重复计数：1秒内只记录一次
      if (this.isCounting && (now - this.lastSwitchTime) < this.debounceTime) {
        return;
      }
      
      // 防止同时触发多个事件重复计数
      if (this.isCounting) {
        return;
      }
      
      this.isCounting = true;
      this.lastSwitchTime = now;
      
      this.switchCount++;
      
      // 显示警告
      this.showWarning = true;
      
      // 超过最大次数，自动提交
      if (this.switchCount >= this.maxSwitchCount) {
        setTimeout(() => {
          this.autoSubmit();
        }, 3000);
      }
      
      // 模拟记录切屏事件（不发送请求）
      this.logSwitchEvent();
      
      // 3秒后重置计数标志，防止短时间内重复计数
      setTimeout(() => {
        this.isCounting = false;
      }, 3000);
    },
    
    // 模拟记录切屏事件（不发送请求）
    logSwitchEvent() {
      const timestamp = new Date().toISOString();
      const data = {
        timestamp,
        switchCount: this.switchCount,
        remainingTime: this.remainingTime,
        userAgent: navigator.userAgent
      };
      
      console.log('切屏事件记录:', data);
      // 这里不发送请求，只是模拟
    },
    
    // 自动提交
    autoSubmit() {
      this.showWarning = false;
      alert(`已切换页面${this.switchCount}次，超过限制，自动提交试卷！`);
      this.submitExam();
    },
    
    // 关闭警告
    closeWarning() {
      this.showWarning = false;
    },
    
    // 切换监控
    toggleMonitoring() {
      this.isMonitoring = !this.isMonitoring;
      if (this.isMonitoring) {
        this.initMonitoring();
      } else {
        this.stopMonitoring();
      }
    },
    
    // 开始计时
    startTimer() {
      this.timer = setInterval(() => {
        if (this.remainingTime > 0) {
          this.remainingTime--;
        } else {
          this.submitExam();
        }
      }, 1000);
    },
    
    // 格式化时间
    formatTime(seconds) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },
    
    // 提交考试
    async submitExam() {
      this.isSubmitting = true;
      
      const examData = {
        answers: this.answers,
        switchCount: this.switchCount,
        remainingTime: this.remainingTime
      };
      
      console.log('提交的考试数据:', examData);
      
      // 模拟提交过程
      setTimeout(() => {
        alert('试卷提交成功！');
        this.isSubmitting = false;
        
        // 在实际应用中，这里会跳转到结果页面
        // this.$router.push('/result');
      }, 1500);
    }
  }
};
</script>

<style scoped>
.exam-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  font-family: Arial, sans-serif;
  background-color: #f9f9f9;
  min-height: 100vh;
}

.warning-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.warning-modal {
  background: white;
  padding: 30px;
  border-radius: 10px;
  text-align: center;
  box-shadow: 0 0 20px rgba(255, 0, 0, 0.3);
  animation: shake 0.5s;
  max-width: 90%;
  width: 300px;
}

.warning-modal h3 {
  color: #ff4444;
  margin-bottom: 15px;
  font-size: 20px;
}

.warning-modal p {
  margin: 10px 0;
  color: #333;
  line-height: 1.5;
}

.warning-modal button {
  margin-top: 20px;
  padding: 10px 30px;
  background-color: #ff4444;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s;
}

.warning-modal button:hover {
  background-color: #cc0000;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
  border-radius: 10px;
  margin-bottom: 20px;
  color: white;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.header h2 {
  margin: 0 0 15px 0;
  text-align: center;
  font-size: 24px;
}

.monitor-info {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  flex-wrap: wrap;
}

.monitor-info span {
  background-color: rgba(255, 255, 255, 0.1);
  padding: 5px 10px;
  border-radius: 20px;
  margin: 2px;
}

.question-list {
  margin-bottom: 30px;
}

.question-item {
  margin-bottom: 30px;
  padding: 25px;
  border: none;
  border-radius: 10px;
  background: white;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  transition: transform 0.3s, box-shadow 0.3s;
}

.question-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.question-item h3 {
  margin-top: 0;
  color: #333;
  border-bottom: 2px solid #667eea;
  padding-bottom: 10px;
  margin-bottom: 20px;
}

.blank-question {
  padding: 10px 0;
}

.question-content {
  font-size: 16px;
  color: #555;
  margin-bottom: 20px;
  line-height: 1.6;
}

.blank-input-group {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
}

.blank-input-group label {
  font-weight: bold;
  margin-bottom: 8px;
  color: #333;
  font-size: 16px;
}

.blank-input {
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.3s, box-shadow 0.3s;
  width: 100%;
  box-sizing: border-box;
}

.blank-input:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
  outline: none;
}

.blank-input::placeholder {
  color: #aaa;
}

.footer {
  display: flex;
  justify-content: space-between;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #e0e0e0;
  background: white;
  padding: 20px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
}

.footer button {
  padding: 12px 30px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  font-weight: bold;
  transition: all 0.3s;
  min-width: 150px;
}

.footer button:first-child {
  background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
  color: white;
}

.footer button:first-child:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(76, 175, 80, 0.3);
}

.footer button:first-child:disabled {
  background: #cccccc;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.monitor-btn {
  background: linear-gradient(135deg, #2196F3 0%, #0b7dda 100%);
  color: white;
}

.monitor-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(33, 150, 243, 0.3);
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
  20%, 40%, 60%, 80% { transform: translateX(5px); }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .exam-container {
    padding: 10px;
  }
  
  .header {
    padding: 15px;
  }
  
  .monitor-info {
    flex-direction: column;
    align-items: center;
  }
  
  .monitor-info span {
    margin-bottom: 5px;
    width: 100%;
    text-align: center;
  }
  
  .question-item {
    padding: 15px;
  }
  
  .footer {
    flex-direction: column;
  }
  
  .footer button {
    width: 100%;
    margin-bottom: 10px;
  }
  
  .footer button:last-child {
    margin-bottom: 0;
  }
}
</style>