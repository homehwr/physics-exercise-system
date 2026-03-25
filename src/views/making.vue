<template>
  <div class="under-construction-page">
    <div class="container">
      <!-- 主视觉区域 -->
      <div class="main-visual">
        <div class="icon-wrapper">
          <div class="construction-icon">
            <svg viewBox="0 0 100 100" class="gear-icon">
              <!-- 大齿轮 -->
              <path d="M50,20 L50,10 L50,20 Z" fill="#3498db" transform="rotate(0,50,50)" class="gear-tooth"/>
              <path d="M50,20 L50,10 L50,20 Z" fill="#3498db" transform="rotate(45,50,50)" class="gear-tooth"/>
              <path d="M50,20 L50,10 L50,20 Z" fill="#3498db" transform="rotate(90,50,50)" class="gear-tooth"/>
              <path d="M50,20 L50,10 L50,20 Z" fill="#3498db" transform="rotate(135,50,50)" class="gear-tooth"/>
              <path d="M50,20 L50,10 L50,20 Z" fill="#3498db" transform="rotate(180,50,50)" class="gear-tooth"/>
              <path d="M50,20 L50,10 L50,20 Z" fill="#3498db" transform="rotate(225,50,50)" class="gear-tooth"/>
              <path d="M50,20 L50,10 L50,20 Z" fill="#3498db" transform="rotate(270,50,50)" class="gear-tooth"/>
              <path d="M50,20 L50,10 L50,20 Z" fill="#3498db" transform="rotate(315,50,50)" class="gear-tooth"/>
              <circle cx="50" cy="50" r="25" fill="white" stroke="#3498db" stroke-width="3"/>
              
              <!-- 小齿轮 -->
              <path d="M20,50 L15,50 L20,50 Z" fill="#2ecc71" transform="rotate(0,20,50)" class="small-gear-tooth"/>
              <path d="M20,50 L15,50 L20,50 Z" fill="#2ecc71" transform="rotate(60,20,50)" class="small-gear-tooth"/>
              <path d="M20,50 L15,50 L20,50 Z" fill="#2ecc71" transform="rotate(120,20,50)" class="small-gear-tooth"/>
              <path d="M20,50 L15,50 L20,50 Z" fill="#2ecc71" transform="rotate(180,20,50)" class="small-gear-tooth"/>
              <path d="M20,50 L15,50 L20,50 Z" fill="#2ecc71" transform="rotate(240,20,50)" class="small-gear-tooth"/>
              <path d="M20,50 L15,50 L20,50 Z" fill="#2ecc71" transform="rotate(300,20,50)" class="small-gear-tooth"/>
              <circle cx="20" cy="50" r="12" fill="white" stroke="#2ecc71" stroke-width="2"/>
              
              <!-- 工具图标 -->
              <path d="M70,30 L85,15 L90,20 L75,35 Z" fill="#f39c12" class="tool-icon"/>
              <rect x="68" y="33" width="2" height="8" fill="#f39c12" transform="rotate(45,69,37)"/>
            </svg>
          </div>
        </div>
        
        <h1 class="title">页面施工中</h1>
        <p class="subtitle">我们正在努力建设这个页面</p>
      </div>

      <!-- 内容卡片 -->
      <div class="content-card">
        <div class="card-header">
          <div class="header-icon">
            <div class="pulse-dot"></div>
            <span class="status-text">开发进行中</span>
          </div>
          <div class="progress-badge">{{ progress }}%</div>
        </div>

        <!-- 进度条 -->
        <div class="progress-section">
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: progress + '%' }"></div>
          </div>
          <div class="progress-labels">
            <span>开发进度</span>
            <span>{{ progress }}%</span>
          </div>
        </div>

        <!-- 描述区域 -->
        <div class="description">
          <p>我们的工程师正在全力以赴，为新功能添砖加瓦。这个页面将带来更优质的学习体验，敬请期待！</p>
          
          <div class="highlight-box">
            <div class="highlight-icon">🚀</div>
            <div class="highlight-content">
              <h4>即将上线</h4>
              <p>智能学情分析 · 个性化学习路径 · 深度数据报告</p>
            </div>
          </div>
        </div>

        <!-- 功能时间线 -->
        <div class="timeline">
          <h3><span class="timeline-icon">📅</span> 开发规划</h3>
          <div class="timeline-items">
            <div class="timeline-item" :class="{ active: index <= 1 }" v-for="(item, index) in timeline" :key="index">
              <div class="timeline-marker"></div>
              <div class="timeline-content">
                <div class="timeline-title">{{ item.title }}</div>
                <div class="timeline-status" :class="item.status">
                  {{ item.statusText }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="action-buttons">
          <button class="btn-primary" @click="goHome">
            <span class="btn-icon">←</span>
            返回首页
          </button>
          <button class="btn-secondary">
            <span class="btn-icon">🔔</span>
            上线提醒
          </button>
        </div>

        <!-- 趣味统计 -->
        <div class="fun-stats">
          <div class="stat-item">
            <div class="stat-value">{{ codeLines.toLocaleString() }}+</div>
            <div class="stat-label">行代码</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ devHours }}+</div>
            <div class="stat-label">开发工时</div>
          </div>
          <!-- <div class="stat-item">
            <div class="stat-value">{{ coffeeCups }}+</div>
            <div class="stat-label">杯咖啡</div>
          </div> -->
        </div>
      </div>

      <!-- 页脚 -->
      <div class="footer">
        <p class="footer-text">
          遇到问题？<a href="#" class="footer-link">联系管理员</a>
        </p>
        <p class="copyright">
          © 2026 随机参数课堂测评系统
        </p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'UnderConstructionPage',
  data() {
    return {
      progress: 35,
      timeline: [
        { title: '需求分析与设计', status: 'completed', statusText: '已完成' },
        { title: '前端界面开发', status: 'in-progress', statusText: '进行中' },
        { title: '后端接口开发', status: 'pending', statusText: '待开始' },
        { title: '测试与优化', status: 'pending', statusText: '待开始' },
        { title: '正式上线', status: 'pending', statusText: '待开始' }
      ],
      codeLines: 75432,
      devHours: 128,
    //   coffeeCups: 89
    }
  },
  mounted() {
    // 模拟进度更新
    this.simulateProgress()
  },
  methods: {
    simulateProgress() {
      const interval = setInterval(() => {
        if (this.progress < 85) {
          this.progress += Math.floor(Math.random() * 3)
          this.codeLines += Math.floor(Math.random() * 100)
          this.devHours += Math.floor(Math.random() * 2)
          this.coffeeCups += Math.floor(Math.random() * 1)
        } else {
          clearInterval(interval)
        }
      }, 3000)
    },
    goHome() {
      this.$router.push('/')
    },
    // notifyMe() {
    //   alert('已设置上线提醒！功能上线时我们会通知您。')
    // }
  }
}
</script>

<style scoped>
.under-construction-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4edf9 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.container {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
}

/* 主视觉区域 */
.main-visual {
  text-align: center;
  margin-bottom: 30px;
  animation: fadeInDown 0.8s ease;
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.icon-wrapper {
  display: inline-block;
  padding: 30px;
  background: white;
  border-radius: 50%;
  box-shadow: 0 8px 25px rgba(52, 152, 219, 0.15);
  margin-bottom: 20px;
  position: relative;
  overflow: hidden;
}

.icon-wrapper::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: conic-gradient(
    transparent,
    rgba(52, 152, 219, 0.1),
    transparent 30%
  );
  animation: rotate 4s linear infinite;
}

@keyframes rotate {
  100% { transform: rotate(360deg); }
}

.construction-icon {
  position: relative;
  z-index: 1;
  width: 120px;
  height: 120px;
}

.gear-icon {
  width: 100%;
  height: 100%;
  animation: rotateReverse 8s linear infinite;
}

@keyframes rotateReverse {
  100% { transform: rotate(-360deg); }
}

.gear-tooth {
  animation: pulse 1.5s ease-in-out infinite alternate;
}

.small-gear-tooth {
  animation: pulse 1.5s ease-in-out infinite alternate-reverse;
}

.tool-icon {
  animation: bounce 2s ease-in-out infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

@keyframes pulse {
  0% { opacity: 0.7; }
  100% { opacity: 1; }
}

.title {
  font-size: 2.5rem;
  font-weight: 700;
  background: linear-gradient(135deg, #3498db, #2ecc71);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 10px 0 5px 0;
  letter-spacing: -0.5px;
}

.subtitle {
  color: #7f8c8d;
  font-size: 1.1rem;
  margin: 0;
  font-weight: 400;
}

/* 内容卡片 */
.content-card {
  background: white;
  border-radius: 20px;
  padding: 30px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(52, 152, 219, 0.1);
  animation: fadeInUp 0.8s ease 0.2s both;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  padding-bottom: 15px;
  border-bottom: 2px solid #f8f9fa;
}

.header-icon {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pulse-dot {
  width: 12px;
  height: 12px;
  background: #2ecc71;
  border-radius: 50%;
  position: relative;
  animation: pulseDot 2s ease-in-out infinite;
}

@keyframes pulseDot {
  0%, 100% { 
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(46, 204, 113, 0.7);
  }
  50% { 
    transform: scale(1.1);
    box-shadow: 0 0 0 6px rgba(46, 204, 113, 0);
  }
}

.status-text {
  color: #2c3e50;
  font-weight: 600;
  font-size: 1.1rem;
}

.progress-badge {
  background: linear-gradient(135deg, #3498db, #2ecc71);
  color: white;
  padding: 6px 12px;
  border-radius: 20px;
  font-weight: 700;
  font-size: 0.9rem;
  box-shadow: 0 3px 10px rgba(52, 152, 219, 0.3);
}

/* 进度条 */
.progress-section {
  margin-bottom: 30px;
}

.progress-bar {
  height: 10px;
  background: #f8f9fa;
  border-radius: 5px;
  overflow: hidden;
  margin-bottom: 8px;
  border: 1px solid #e0e0e0;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #3498db, #2ecc71);
  border-radius: 5px;
  transition: width 1s ease-in-out;
  position: relative;
  overflow: hidden;
}

.progress-fill::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.4),
    transparent
  );
  animation: shimmer 2s infinite;
}

@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

.progress-labels {
  display: flex;
  justify-content: space-between;
  font-size: 0.9rem;
  color: #7f8c8d;
}

/* 描述区域 */
.description p {
  color: #5d6d7e;
  line-height: 1.6;
  margin-bottom: 20px;
  font-size: 1rem;
}

.highlight-box {
  background: linear-gradient(135deg, rgba(52, 152, 219, 0.1), rgba(46, 204, 113, 0.1));
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
  border-left: 4px solid #3498db;
  margin: 25px 0;
}

.highlight-icon {
  font-size: 2rem;
  flex-shrink: 0;
}

.highlight-content h4 {
  margin: 0 0 5px 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.highlight-content p {
  margin: 0;
  color: #5d6d7e;
  font-size: 0.95rem;
  opacity: 0.9;
}

/* 时间线 */
.timeline {
  margin: 30px 0;
}

.timeline h3 {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #2c3e50;
  font-size: 1.2rem;
  margin-bottom: 20px;
}

.timeline-items {
  position: relative;
  padding-left: 20px;
}

.timeline-items::before {
  content: '';
  position: absolute;
  left: 6px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #f0f0f0;
}

.timeline-item {
  display: flex;
  margin-bottom: 20px;
  position: relative;
  opacity: 0.6;
  transition: all 0.3s ease;
}

.timeline-item.active {
  opacity: 1;
}

.timeline-item:last-child {
  margin-bottom: 0;
}

.timeline-marker {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #e0e0e0;
  border: 3px solid white;
  margin-right: 15px;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
}

.timeline-item.active .timeline-marker {
  background: #3498db;
  animation: markerPulse 2s infinite;
}

@keyframes markerPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(52, 152, 219, 0.4); }
  50% { box-shadow: 0 0 0 6px rgba(52, 152, 219, 0); }
}

.timeline-item.completed .timeline-marker {
  background: #2ecc71;
}

.timeline-content {
  flex: 1;
  padding-bottom: 5px;
}

.timeline-title {
  color: #2c3e50;
  font-weight: 600;
  margin-bottom: 4px;
  font-size: 1rem;
}

.timeline-status {
  font-size: 0.85rem;
  padding: 2px 8px;
  border-radius: 12px;
  display: inline-block;
  font-weight: 500;
}

.timeline-status.completed {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.timeline-status.in-progress {
  background: rgba(52, 152, 219, 0.1);
  color: #3498db;
}

.timeline-status.pending {
  background: #f8f9fa;
  color: #95a5a6;
}

/* 操作按钮 */
.action-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin: 30px 0;
}

button {
  padding: 14px 20px;
  border: none;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.3s ease;
  outline: none;
}

.btn-primary {
  background: linear-gradient(135deg, #3498db, #2ecc71);
  color: white;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(52, 152, 219, 0.4);
}

.btn-primary:active {
  transform: translateY(0);
}

.btn-secondary {
  background: white;
  color: #3498db;
  border: 2px solid #3498db;
}

.btn-secondary:hover {
  background: rgba(52, 152, 219, 0.05);
  transform: translateY(-2px);
}

.btn-icon {
  font-size: 1.1rem;
}

/* 趣味统计 */
.fun-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  background: #f8f9fa;
  padding: 20px;
  border-radius: 15px;
  margin: 25px 0;
  border: 1px solid #e0e0e0;
}

.stat-item {
  text-align: center;
  padding: 10px;
}

.stat-value {
  font-size: 1.8rem;
  font-weight: 700;
  color: #3498db;
  margin-bottom: 5px;
  font-feature-settings: "tnum";
}

.stat-label {
  font-size: 0.85rem;
  color: #7f8c8d;
  font-weight: 500;
}

/* 页脚 */
.footer {
  text-align: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid rgba(0,0,0,0.05);
  color: #95a5a6;
  font-size: 0.9rem;
  animation: fadeIn 1s ease 0.4s both;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.footer-text {
  margin-bottom: 8px;
}

.footer-link {
  color: #3498db;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s;
}

.footer-link:hover {
  color: #2980b9;
  text-decoration: underline;
}

.copyright {
  margin: 0;
  font-size: 0.85rem;
  opacity: 0.8;
}

/* 响应式设计 */
@media (max-width: 640px) {
  .container {
    padding: 10px;
  }
  
  .content-card {
    padding: 20px;
  }
  
  .title {
    font-size: 2rem;
  }
  
  .action-buttons {
    grid-template-columns: 1fr;
  }
  
  .fun-stats {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  
  .icon-wrapper {
    padding: 20px;
  }
  
  .construction-icon {
    width: 100px;
    height: 100px;
  }
}
</style>