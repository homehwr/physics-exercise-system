<template>
  <div class="quick-assessment-page">
    <!-- 固定在顶部的导航栏 -->
    <div class="fixed-header">
      <van-nav-bar
        title="快速测评"
        left-text="退出答题"
        left-arrow
        @click-left="confirmExit"
        class="app-nav-bar"
      >
        <template #right>
          <div class="assessment-status">
            <van-tag 
              v-if="assessmentStatus === 'joined'"
              type="primary" 
              size="small"
              round
            >
              进行中
            </van-tag>
            <van-tag 
              v-else-if="assessmentStatus === 'submitted'"
              type="success" 
              size="small"
              round
            >
              已提交
            </van-tag>
            <van-tag 
              v-else-if="assessmentStatus === 'ended'"
              type="warning" 
              size="small"
              round
            >
              已结束
            </van-tag>
          </div>
        </template>
      </van-nav-bar>
    </div>

    <!-- 加载状态 -->
    <div class="loading-overlay" v-if="loading">
      <van-loading size="24px" color="#3498db" vertical>正在加载...</van-loading>
    </div>

    <!-- 加入测评页面 -->
    <div class="join-container" v-if="!loading && !assessmentJoined && !showResult" :style="contentStyle">
      <div class="join-header">
        <van-icon name="qr" size="60px" color="#3498db" />
        <h2 class="join-title">加入快速测评</h2>
        <p class="join-subtitle">请输入老师提供的6位接入码加入答题</p>
      </div>
      
      <div class="join-form">
        <van-field
          v-model="accessCode"
          placeholder="请输入6位接入码"
          maxlength="6"
          center
          clearable
          :rules="[{ required: true, message: '请输入接入码' }]"
          class="access-code-input"
        >
          <template #left-icon>
            <van-icon name="label" color="#3498db" />
          </template>
        </van-field>
        
        <div class="join-hint">
          <van-icon name="info" size="12px" color="#909399" />
          <span>接入码通常由老师在课堂上提供</span>
        </div>
      </div>
      
      <div class="join-actions">
        <van-button 
          round 
          type="primary" 
          size="large"
          @click="joinAssessment"
          :loading="joining"
          :disabled="!accessCode || accessCode.length !== 6"
          class="join-button"
        >
          <van-icon name="success" />
          加入测评
        </van-button>
      </div>
      
      <div class="join-footer">
        <p>加入后即可开始答题，请确保网络连接稳定</p>
      </div>
    </div>

    <!-- 题目展示区域 -->
    <div class="assessment-content" v-if="!loading && assessmentJoined && currentQuestion && !showResult" :style="contentStyle">
      <!-- 题目头部信息 -->
      <div class="question-header">
        <div class="question-status">
          <span class="question-order">快速测评</span>
          <div class="question-right-info">
            <van-tag 
              :type="currentQuestion.template_type === 1 ? 'primary' : 'warning'" 
              size="medium"
            >
              {{ currentQuestion.template_type_display }}
            </van-tag>
            <span class="question-score">满分: 25分</span>
          </div>
        </div>
        
        <div class="question-meta">
          <span class="question-blanks">{{ currentQuestion.blank_count }}空</span>
          <div class="knowledge-tags">
            <van-tag 
              v-if="currentQuestion.knowledge_points && currentQuestion.knowledge_points.length > 0"
              v-for="(point, index) in currentQuestion.knowledge_points.slice(0, 2)"
              :key="index"
              size="mini"
              type="info"
            >
              {{ point }}
            </van-tag>
          </div>
        </div>
      </div>

      <!-- 题目内容区域 -->
      <div class="question-content">
        <!-- 随机参数提示 -->
        <div class="random-params-tip" v-if="currentQuestion.template_type === 2">
          <van-icon name="info-o" color="#3498db" size="14px" />
          <span>本题为随机参数题，您的题目参数与他人不同</span>
        </div>
        
        <!-- 测评信息 -->
        <div class="assessment-info">
          <div class="info-item">
            <van-icon name="user-circle-o" size="12px" />
            <span>发布老师: {{ currentQuestion.teacher_name }}</span>
          </div>
          <div class="info-item">
            <van-icon name="clock-o" size="12px" />
            <span>加入时间: {{ formatTime(currentQuestion.created_at) }}</span>
          </div>
          <!-- 切屏监控状态 -->
          <div class="info-item">
            <van-icon name="shield-o" :color="isMonitoring ? '#2ecc71' : '#e74c3c'" size="12px" />
            <span>监控状态: {{ isMonitoring ? '开启' : '关闭' }}</span>
            <span class="switch-count">切屏: {{ switchCount }}次</span>
          </div>
        </div>

        <!-- 题目内容（包含LaTeX公式） -->
        <div class="question-text" v-html="renderedQuestionHtml"></div>
        <!-- 图片展示 -->
        <div class="question-image" v-if="currentQuestion.question_image">
          <van-image
            fit="contain"
            :src="currentQuestion.question_image"
            @click="previewImage(currentQuestion.question_image)"
          />
        </div>
        
        <!-- 参数展示区域 -->
        <div class="parameters-section" v-if="currentQuestion.generated_parameters && Object.keys(currentQuestion.generated_parameters).length > 0">
          <div class="parameters-header">
            <van-icon name="setting-o" color="#3498db" size="14px" />
            <span>您的题目参数</span>
            <van-tag v-if="paramsChanged" type="warning" size="mini" class="new-params-tag">新参数</van-tag>
          </div>
          <div class="parameters-grid">
            <div 
              v-for="(value, key) in currentQuestion.generated_parameters" 
              :key="key"
              class="parameter-item"
            >
              <span class="param-name">{{ key }} =</span>
              <span class="param-value">{{ value }}</span>
            </div>
          </div>
        </div>

        <!-- 答案输入区域 -->
        <div class="answer-section">
          <div class="answer-header">
            <van-icon name="edit" color="#3498db" size="14px" />
            <span>填写答案</span>
            <span class="answer-note" v-if="currentQuestion.blank_count > 1">(共{{ currentQuestion.blank_count }}空)</span>
          </div>
          
          <div class="answer-inputs">
            <!-- 单空的情况 -->
            <div v-if="currentQuestion.blank_count === 1" class="single-answer">
              <van-field
                v-model="currentAnswers[0]"
                :placeholder="getAnswerPlaceholder(0)"
                size="large"
                clearable
                @input="onAnswerInput"
                :class="{ 'answer-input-active': currentAnswers[0] }"
                :disabled="assessmentStatus === 'submitted' || assessmentStatus === 'ended'"
              >
                <template #left-icon>
                  <span class="blank-label">答案</span>
                </template>
              </van-field>
            </div>
            
            <!-- 多空的情况 -->
            <div v-else class="multiple-answers">
              <div 
                v-for="(answer, index) in currentAnswers" 
                :key="index"
                class="answer-item"
              >
                <van-field
                  v-model="currentAnswers[index]"
                  :placeholder="getAnswerPlaceholder(index)"
                  size="large"
                  clearable
                  @input="onAnswerInput"
                  :class="{ 'answer-input-active': currentAnswers[index] }"
                  :disabled="assessmentStatus === 'submitted' || assessmentStatus === 'ended'"
                >
                  <template #left-icon>
                    <span class="blank-label">空{{ index + 1 }}</span>
                  </template>
                </van-field>
              </div>
            </div>
          </div>

          <!-- 保存状态提示 -->
          <div class="save-status" v-if="savingStatus">
            <van-icon 
              :name="savingStatus.icon" 
              :color="savingStatus.color" 
              size="12px" 
            />
            <span>{{ savingStatus.text }}</span>
          </div>
        </div>
      </div>

      <!-- 底部操作按钮 -->
      <div class="action-buttons">
        <!-- 保存答案按钮 -->
        <!-- <van-button 
          round 
          type="default" 
          size="large"
          @click="saveAnswer"
          :loading="saving"
          :disabled="assessmentStatus === 'submitted' || assessmentStatus === 'ended' || !hasAnswer"
          class="save-button"
        >
          <van-icon name="checked" />
          保存答案
        </van-button> -->
        
        <!-- 提交按钮 -->
        <van-button 
          round 
          type="primary" 
          size="large"
          @click="submitAnswer"
          :loading="submitting"
          :disabled="assessmentStatus === 'submitted' || assessmentStatus === 'ended' || !hasAnswer"
          class="submit-button"
        >
          <van-icon name="success" />
          提交答案
        </van-button>
      </div>
    </div>

    <!-- 结果展示页面 -->
    <div class="result-container" v-if="showResult" :style="contentStyle">
      <div class="result-header">
        <van-icon name="passed" color="#2ecc71" size="48px" />
        <h2 class="result-title">{{ resultTitle }}</h2>
        <p class="result-subtitle">{{ resultSubtitle }}</p>
      </div>
      
      <div class="result-card">
        <h3 class="card-title">答题结果</h3>
        <div class="result-info">
          <div class="info-item">
            <van-icon name="description" color="#3498db" size="16px" />
            <span class="info-label">测评名称</span>
            <span class="info-value">{{ assessmentTitle }}</span>
          </div>
          <div class="info-item">
            <van-icon name="user-circle-o" color="#3498db" size="16px" />
            <span class="info-label">发布老师</span>
            <span class="info-value">{{ currentQuestion?.teacher_name || '未知老师' }}</span>
          </div>
          <div class="info-item" v-if="resultData.score !== undefined">
            <van-icon name="award" color="#3498db" size="16px" />
            <span class="info-label">得分</span>
            <span class="info-value">
              <span :class="getScoreClass(resultData.score)">{{ resultData.score.toFixed(1) }}</span>分
            </span>
          </div>
          <div class="info-item" v-if="resultData.accuracy !== undefined">
            <van-icon name="chart-trending-o" color="#3498db" size="16px" />
            <span class="info-label">正确率</span>
            <span class="info-value">{{ resultData.accuracy }}%</span>
          </div>
          <div class="info-item" v-if="resultData.correct_count !== undefined">
            <van-icon name="success" color="#3498db" size="16px" />
            <span class="info-label">答对数量</span>
            <span class="info-value">{{ resultData.correct_count }}/{{ resultData.total_count }}</span>
          </div>
          <div class="info-item" v-if="resultData.submitted_at">
            <van-icon name="clock-o" color="#3498db" size="16px" />
            <span class="info-label">提交时间</span>
            <span class="info-value">{{ formatTime(resultData.submitted_at) }}</span>
          </div>
        </div>
        
        <!-- 详细答案对比 -->
        <div class="answer-details" v-if="resultData.detailed_results && resultData.detailed_results.length > 0">
          <h3 class="details-title">题目详情</h3>
          <div class="question-text" v-html="renderedQuestionHtmlResult"></div>
          <h3 class="details-title">答案详情</h3>
          <div class="details-list">
            <div 
              v-for="(detail, index) in resultData.detailed_results" 
              :key="index"
              class="detail-item"
              :class="{ 'correct': detail.is_correct, 'incorrect': !detail.is_correct }"
            >
              <div class="detail-header">
                <span class="detail-index">填空 {{ index + 1 }}</span>
                <van-tag 
                  :type="detail.is_correct ? 'success' : 'danger'" 
                  size="mini"
                  round
                >
                  {{ detail.is_correct ? '正确' : '错误' }}
                </van-tag>
              </div>
              <div class="detail-content">
                <div class="detail-row">
                  <span class="detail-label">您的答案：</span>
                  <span class="detail-value student-answer">{{ detail.student_answer }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">标准答案：</span>
                  <span class="detail-value correct-answer">{{ detail.correct_answer }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="result-actions">
        <van-button 
          round 
          type="default" 
          size="large"
          @click="backToHome"
          class="result-button"
        >
          返回首页
        </van-button>
      </div>
    </div>
  </div>
</template>

<script>
import { 
  NavBar, 
  Icon, 
  Tag, 
  Button, 
  Loading, 
  Field,
  Dialog,
  Toast,
  Image,
  ImagePreview,
  Notify
} from 'vant';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default {
  name: 'QuickAnswer',
  components: {
    [NavBar.name]: NavBar,
    [Icon.name]: Icon,
    [Tag.name]: Tag,
    [Button.name]: Button,
    [Loading.name]: Loading,
    [Field.name]: Field,
    [Image.name]: Image,
    [Notify.name]: Notify
  },
  data() {
    return {
      // 切屏监控相关
      isMonitoring: true,
      switchCount: 0,
      paramsChanged: false,
      lastSwitchTime: 0,
      switchDebounceTime: 2000, // 2秒内不重复计数
      visibilityChange: null,
      hidden: null,
      lastFocusCheck: 0, 
      
      // 加载状态
      loading: false,
      joining: false,
      saving: false,
      submitting: false,
      
      // 接入码相关
      accessCode: '',
      assessmentJoined: false,
      assessmentRecordId: null,
      assessmentId: null,
      assessmentTitle: '快速测评',
      assessmentStatus: 'joined', // joined, submitted, ended
      
      // 题目信息
      currentQuestion: null,
      currentAnswers: [],
      
      // 结果信息
      showResult: false,
      resultData: {},
      resultTitle: '提交成功！',
      resultSubtitle: '您的答案已成功提交',
      
      // 轮询相关
      pollingInterval: null,
      pollingEnabled: true,
      pollingIntervalTime: 8000, // 8秒轮询一次
      pollingTimeout: 30000, // 轮询超时时间
      
      // 保存状态
      savingStatus: null,
      hasUnsavedChanges: false,
      hasAnswer: false,
      
      // 样式相关
      contentStyle: {
        paddingTop: '70px'
      }
    };
  },
  computed: {
    renderedQuestionHtml() {
      if (!this.currentQuestion) return '';
      let content = this.currentQuestion.content || '';
      
      // 替换参数占位符（如果有）
      if (this.currentQuestion.generated_parameters && Object.keys(this.currentQuestion.generated_parameters).length > 0) {
        content = this.replaceParameters(content, this.currentQuestion.generated_parameters);
      }
      
      // 渲染题目内容（包含填空标记和LaTeX）
      return this.renderQuestionContent(content);
    },
    renderedQuestionHtmlResult() {
      if (!this.resultData.question_data) return '';
      let content = this.resultData.question_data.content || '';
      
      // 替换参数占位符（如果有）
      if (this.resultData.question_data.generated_parameters && Object.keys(this.resultData.question_data.generated_parameters).length > 0) {
        content = this.replaceParameters(content, this.resultData.question_data.generated_parameters);
      }
      
      // 渲染题目内容（包含填空标记和LaTeX）
      return this.renderQuestionContent(content);
    },
  },
  mounted() {
    // 尝试从路由获取接入码
    const accessCode = this.$route.query.access_code || this.$route.query.code;
    if (accessCode) {
      this.accessCode = accessCode;
      this.joinAssessment();
    }
    
    // 初始化切屏监控
    this.initSwitchMonitoring();
  },
  beforeDestroy() {
    this.stopPolling();
    this.stopSwitchMonitoring();
  },
  methods: {
    // 初始化切屏监控
    initSwitchMonitoring() {
      // 检测浏览器支持的页面可见性API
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
      
      // 监听窗口焦点变化（备用方案）
      window.addEventListener('blur', this.handleWindowBlur);
      window.addEventListener('focus', this.handleWindowFocus);
      
      // 监听页面离开
      window.addEventListener('beforeunload', this.handleBeforeUnload);
      window.addEventListener('pagehide', this.handlePageHide);
    },
    
    // 停止切屏监控
    stopSwitchMonitoring() {
      if (this.visibilityChange) {
        document.removeEventListener(this.visibilityChange, this.handleVisibilityChange);
      }
      window.removeEventListener('blur', this.handleWindowBlur);
      window.removeEventListener('focus', this.handleWindowFocus);
      window.removeEventListener('beforeunload', this.handleBeforeUnload);
      window.removeEventListener('pagehide', this.handlePageHide);
    },
    
    // 页面可见性变化处理
    handleVisibilityChange() {
      if (this.isMonitoring && this.assessmentJoined && !this.showResult) {
        if (document[this.hidden]) {
          this.recordSwitch();
        } else {
          // 页面重新获得焦点时的处理
          this.handlePageFocus();
        }
      }
    },
    
    // 窗口失焦处理
    handleWindowBlur() {
      if (this.isMonitoring && this.assessmentJoined && !this.showResult && !document[this.hidden]) {
        this.recordSwitch();
      }
    },
    
    // 窗口获得焦点处理
    handleWindowFocus() {
      // 页面重新获得焦点
      this.handlePageFocus();
    },
    
    // 页面离开警告
    handleBeforeUnload(e) {
      if (this.isMonitoring && this.assessmentJoined && !this.showResult) {
        e.preventDefault();
        e.returnValue = '您确定要离开吗？离开页面将记录为切屏。';
        return e.returnValue;
      }
    },
    
    // 页面隐藏处理
    handlePageHide() {
      if (this.isMonitoring && this.assessmentJoined && !this.showResult) {
        this.recordSwitch();
      }
    },
    
    // 页面获得焦点处理
    handlePageFocus() {
      // 页面重新获得焦点时，可以重新加载题目以检查状态
      if (this.assessmentJoined && !this.showResult && this.assessmentStatus === 'joined') {
        console.log('页面重新获得焦点，重新检查题目状态');
        
        // 可以添加一个标记，防止过于频繁的检查
        if (this.lastFocusCheck) {
          const now = Date.now();
          if (now - this.lastFocusCheck < 5000) { // 5秒内只检查一次
            return;
          }
        }
        this.lastFocusCheck = Date.now();
        
        // 重新加载题目
        this.loadQuestion();
      }
    },
    
    // 记录切屏
    recordSwitch() {
      const now = Date.now();
      
      // 防重复触发：2秒内只记录一次
      if (now - this.lastSwitchTime < this.switchDebounceTime) {
        return;
      }
      
      this.lastSwitchTime = now;
      this.switchCount++;
      
      // 只有在答题页面且是随机参数题时才触发弹窗
      if (this.currentQuestion?.template_type === 2 && 
          this.assessmentStatus === 'joined') { // this.switchCount >= 2
        
          Dialog.alert({
            title: '⚠️ 检测到切换页面',
            message: `检测到您已切换页面${this.switchCount}次，系统将为您生成新的题目参数，请专注于答题，避免切换页面！`,
            confirmButtonText: '继续答题',
            // cancelButtonText: '继续答题',
            // showCancelButton: true,
            closeOnClickOverlay: false,
            // 允许 HTML
            allowHtml: true
          }).then(() => {
            // 确认按钮回调
            this.handleSwitchConfirm();
          }).catch(() => {
            // 取消按钮回调
            this.handleSwitchConfirm();
          });
      } else {
        // 非随机参数题，只记录次数
        Notify({
          type: 'warning',
          message: `检测到切换页面 (${this.switchCount}次)`,
          duration: 2000
        });
      }
    },
    
    // 处理切屏确认
    async handleSwitchConfirm() {  
      // 调用重新生成参数
      await this.regenerateParameters();
    },
    
    // 生成新参数
    async regenerateParameters() {
      if (!this.assessmentRecordId || !this.assessmentId) {
        Toast.fail('无法重新生成参数：未找到测评记录');
        return;
      }
      
      Toast.loading({
        message: '正在重新生成参数...',
        forbidClick: true,
        duration: 0
      });
      
      try {
        // 调用重新生成参数接口
        const response = await this.$axios.post('/quick-student/regenerate-parameters', {
          assessment_id: this.assessmentId,
          record_id: this.assessmentRecordId
        });
        
        Toast.clear();
        
        if (response.data.success) {
          const newQuestionData = response.data.data;
          
          // 更新题目数据
          this.currentQuestion = {
            ...this.currentQuestion,
            ...newQuestionData
          };
          this.paramsChanged = true;
          
          // 清空已输入的答案
          this.currentAnswers = new Array(newQuestionData.blank_count || 1).fill('');
          this.hasAnswer = false;
          this.hasUnsavedChanges = false;
          
          // 显示新参数提示
          Notify({
            type: 'primary',
            message: '检测到切换页面，题目参数已重新生成，请重新作答',
            duration: 3000,
            position: 'top'
          });
          
          Toast.success('题目参数已重新生成');
        } else {
          Toast.fail(response.data.message || '重新生成参数失败');
        }
      } catch (error) {
        Toast.clear();
        console.error('重新生成参数接口错误:', error);
        
        if (error.response) {
          Toast.fail(`重新生成参数失败: ${error.response.data.message || '服务器错误'}`);
        } else {
          Toast.fail('网络错误，请检查连接');
        }
      }
    },
    
    // 格式化时间
    formatTime(timestamp) {
      if (!timestamp) return '';
      
      const date = new Date(timestamp);
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      
      return `${hours}:${minutes}`;
    },
    
    // 获取分数样式类
    getScoreClass(score) {
      if (score >= 20) return 'score-high';
      if (score >= 15) return 'score-medium';
      if (score >= 10) return 'score-low';
      return 'score-very-low';
    },
    
    // 获取答案占位符
    getAnswerPlaceholder(index) {
      const placeholders = [
        '请输入答案',
        '请输入数值',
        '请输入计算结果',
        '请填写答案',
        '请输入解答'
      ];
      return placeholders[index] || '请输入答案';
    },
    
    // 预览图片
    previewImage(url) {
      ImagePreview({
        images: [url],
        closeable: true,
        showIndex: false
      });
    },
    
    // 加入测评
    async joinAssessment() {
      if (!this.accessCode || this.accessCode.length !== 6) {
        Toast.fail('请输入6位接入码');
        return;
      }
      
      this.joining = true;
      
      try {
        const response = await this.$axios.post('/quick-student/join', {
          access_code: this.accessCode
        });
        
        if (response.data.success) {
          const data = response.data.data;
          
          this.assessmentId = data.assessment_id;
          this.assessmentRecordId = data.record_id;
          this.assessmentStatus = data.status;
          this.assessmentTitle = data.title || '快速测评';
          this.assessmentJoined = true;
          
          // 检查是否重新生成了参数
          if (data.parameters_regenerated) {
            Notify({
              type: 'warning',
              message: '检测到重新进入，题目参数已重新生成',
              duration: 3000
            });
          }
          
          if (data.has_submitted) {
            this.loadResult();
          } else {
            await this.loadQuestion();
            
            // 启动轮询
            this.startPolling();
            
            if (data.parameters_regenerated) {
              Toast.success('重新加入成功，题目参数已重新生成！');
            } else {
              Toast.success('加入测评成功！');
            }
          }
        } else {
          Toast.fail(response.data.message || '加入测评失败');
        }
      } catch (error) {
        console.error('加入测评失败:', error);
        Toast.fail('网络错误，请稍后重试');
      } finally {
        this.joining = false;
      }
    },
    
    // 加载题目
    async loadQuestion() {
      this.loading = true;
      
      try {
        const response = await this.$axios.get(`/quick-student/question/${this.assessmentRecordId}`);
        
        if (response.data.success) {
          const data = response.data.data;
          
          if (data.has_submitted) {
            this.loadResult();
            return;
          }
          
          this.currentQuestion = data;
          this.assessmentTitle = data.title || this.assessmentTitle;
          
          // 检查是否重新生成了参数
          if (data.parameters_regenerated) {
            this.paramsChanged = true;
            // 清空之前的答案
            this.currentAnswers = new Array(data.blank_count || 1).fill('');
            this.hasAnswer = false;
            
            Notify({
              type: 'warning',
              message: '题目参数已重新生成，请重新作答',
              duration: 3000
            });
          } else if (data.saved_answers && data.saved_answers.length > 0) {
            this.currentAnswers = [...data.saved_answers];
            this.hasAnswer = this.currentAnswers.some(answer => answer && answer.trim() !== '');
          } else {
            this.currentAnswers = new Array(data.blank_count || 1).fill('');
            this.hasAnswer = false;
          }
        } else {
          Toast.fail(response.data.message || '加载题目失败');
        }
      } catch (error) {
        console.error('加载题目失败:', error);
        Toast.fail('网络错误，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    
    // 渲染题目内容
    renderQuestionContent(content) {
      let result = content || '';
      
      result = result.replace(/_{6,}/g, '<span class="blank-highlight">__________</span>');
      result = result.replace(/\n/g, '<br>');
      result = this.renderLatexInContentEnhanced(result);
      
      return result;
    },
    
    renderLatexInContentEnhanced(content) {
      if (!content || typeof content !== 'string') return content;
      try {
        const entities = {
          '&lt;': '<',
          '&gt;': '>',
          '&amp;': '&',
          '&quot;': '"',
          '&#39;': "'"
        };
        
        const tempMarkers = {};
        let result = content;
        
        Object.keys(entities).forEach(entity => {
          const marker = `__HTML_ENTITY_${Object.keys(tempMarkers).length}__`;
          tempMarkers[marker] = entities[entity];
          result = result.replace(new RegExp(entity, 'g'), marker);
        });
        
        const patterns = [
          { regex: /\$\$([\s\S]*?)\$\$/g, displayMode: true },
          { regex: /(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g, displayMode: false },
          { regex: /\\\[([\s\S]*?)\\\]/g, displayMode: true },
          { regex: /\\\(([\s\S]*?)\\\)/g, displayMode: false },
          { regex: /\\begin\{equation\}([\s\S]*?)\\end\{equation\}/g, displayMode: true },
          { regex: /\\begin\{align\}([\s\S]*?)\\end\{align\}/g, displayMode: true }
        ];
        
        patterns.forEach(({ regex, displayMode }) => {
          result = result.replace(regex, (match, formula) => {
            try {
              let cleanFormula = formula.trim();
              Object.keys(tempMarkers).forEach(marker => {
                cleanFormula = cleanFormula.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
              });
              return katex.renderToString(cleanFormula, {
                throwOnError: false,
                displayMode: displayMode,
                fleqn: false,
                leqno: false,
                macros: {
                  "\\RR": "\\mathbb{R}",
                  "\\CC": "\\mathbb{C}",
                  "\\ZZ": "\\mathbb{Z}",
                  "\\QQ": "\\mathbb{Q}",
                  "\\NN": "\\mathbb{N}"
                }
              });
            } catch (error) {
              console.warn('LaTeX渲染失败:', formula.substring(0, 50) + '...', error);
              let originalMatch = match;
              Object.keys(tempMarkers).forEach(marker => {
                originalMatch = originalMatch.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
              });
              return this.wrapLatexError(originalMatch, error);
            }
          });
        });
        
        Object.keys(tempMarkers).forEach(marker => {
          result = result.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
        });
        
        return result;
      } catch (error) {
        console.error('处理LaTeX时发生全局错误:', error);
        return content;
      }
    },
    
    wrapLatexError(match, error) {
      return `<span class="latex-error" title="LaTeX渲染失败: ${error.message}">${match}</span>`;
    },
    
    escapeRegExp(string) {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    },
    
    replaceParameters(content, parameters) {
      let result = content;
      
      Object.keys(parameters).forEach(key => {
        const placeholder = `{{${key}}}`;
        const value = parameters[key];
        const regex = new RegExp(this.escapeRegExp(placeholder), 'g');
        result = result.replace(regex, 
          `<span class="param-highlight" data-param="${key}">${value}</span>`);
      });
      
      return result;
    },
    
    // 答案输入处理
    onAnswerInput() {
      if (this.assessmentStatus === 'submitted' || this.assessmentStatus === 'ended') return;
      
      this.hasUnsavedChanges = true;
      this.hasAnswer = this.currentAnswers.some(answer => answer && answer.trim() !== '');
    },
    
    // 保存答案
    // async saveAnswer() {
    //   if (!this.hasAnswer) {
    //     Toast.fail('请先输入答案');
    //     return;
    //   }
      
    //   this.saving = true;
    //   this.showSavingStatus('saving');
      
    //   try {
    //     const response = await this.$axios.post('/quick-student/save-answer', {
    //       assessment_id: this.assessmentId,
    //       student_answers: this.currentAnswers
    //     });
        
    //     if (response.data.success) {
    //       this.showSavingStatus('saved');
    //       this.hasUnsavedChanges = false;
    //       Toast.success('答案保存成功');
    //     } else {
    //       this.showSavingStatus('error');
    //       Toast.fail(response.data.message || '保存答案失败');
    //     }
    //   } catch (error) {
    //     console.error('保存答案失败:', error);
    //     this.showSavingStatus('error');
    //     Toast.fail('网络错误，保存答案失败');
    //   } finally {
    //     this.saving = false;
    //   }
    // },
    
    // 提交答案
    async submitAnswer() {
      if (!this.hasAnswer) {
        Toast.fail('请先输入答案');
        return;
      }
      
      Dialog.confirm({
        title: '提交确认',
        message: '确定要提交答案吗？提交后将无法修改',
        confirmButtonText: '确认提交',
        cancelButtonText: '再检查一下',
        confirmButtonColor: '#3498db'
      }).then(async () => {
        this.submitting = true;
        
        try {
          const response = await this.$axios.post('/quick-student/submit', {
            assessment_id: this.assessmentId,
            student_answers: this.currentAnswers
          });
          
          if (response.data.success) {
            this.assessmentStatus = 'submitted';
            this.stopPolling();
            this.stopSwitchMonitoring(); // 停止切屏监控
            this.loadResult();
            Toast.success('提交成功！');
          } else {
            Toast.fail(response.data.message || '提交失败');
          }
        } catch (error) {
          console.error('提交答案失败:', error);
          Toast.fail('网络错误，提交失败');
        } finally {
          this.submitting = false;
        }
      }).catch(() => {
        // 用户取消
      });
    },
    
    // 加载结果
    async loadResult() {
      this.loading = true;
      
      try {
        const response = await this.$axios.get(`/quick-student/result/${this.assessmentRecordId}`);
        
        if (response.data.success) {
          this.resultData = response.data.data;
          this.assessmentTitle = this.resultData.title || this.assessmentTitle;
          this.showResult = true;
          
          if (this.resultData.is_correct === true) {
            this.resultTitle = '答题正确！';
            this.resultSubtitle = '恭喜您答对了所有题目';
          } else if (this.resultData.is_correct === false) {
            this.resultTitle = '答题完成';
            this.resultSubtitle = '请查看答题详情';
          } else {
            this.resultTitle = '提交成功！';
            this.resultSubtitle = '您的答案已成功提交';
          }
        } else {
          Toast.fail(response.data.message || '加载结果失败');
        }
      } catch (error) {
        console.error('加载结果失败:', error);
        Toast.fail('网络错误，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    
    // 开始轮询
    startPolling() {
      this.pollingEnabled = true;
      
      this.pollingInterval = setInterval(async () => {
        if (!this.pollingEnabled || !this.assessmentJoined || this.showResult) return;
        
        try {
          const response = await this.$axios.get(`/quick-student/polling/${this.assessmentRecordId}`, {
            timeout: this.pollingTimeout
          });
          
          if (response.data.success) {
            const data = response.data.data;
            
            this.assessmentStatus = data.record_status;
            
            if (data.is_ended && this.assessmentStatus === 'joined') {
              console.log('老师已结束测评，触发自动提交流程');
              this.assessmentStatus = 'ended';
              this.stopPolling();
              
              if (this.hasAnswer) {
                this.autoSubmitOnEnd();
              } else {
                this.showForceEndDialog();
              }
            }
            
            if (data.has_submitted) {
              console.log('学生已提交答案，停止轮询');
              this.stopPolling();
              this.loadResult();
            }
          }
        } catch (error) {
          console.error('轮询检查失败:', error);
          if (error.response && error.response.status === 401) {
            this.stopPolling();
            this.showAuthError();
          }
        }
      }, this.pollingIntervalTime);
    },
    
    // 停止轮询
    stopPolling() {
      this.pollingEnabled = false;
      if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
        this.pollingInterval = null;
      }
    },
    
    // 测评结束时自动提交
    async autoSubmitOnEnd() {
      if (!this.hasAnswer) return;
      
      Toast.loading({
        message: '测评已结束，正在自动提交答案...',
        forbidClick: true,
        duration: 0
      });
      
      try {
        const response = await this.$axios.post('/quick-student/submit', {
          assessment_id: this.assessmentId,
          student_answers: this.currentAnswers
        });
        
        Toast.clear();
        
        if (response.data.success) {
          this.assessmentStatus = 'submitted';
          this.stopSwitchMonitoring(); // 停止切屏监控
          this.loadResult();
          Toast.success('答案已自动提交');
        } else {
          Toast.fail('自动提交失败，请手动提交');
        }
      } catch (error) {
        console.error('自动提交失败:', error);
        Toast.fail('网络错误，自动提交失败');
      }
    },
    
    // 显示强制结束对话框
    showForceEndDialog() {
      Dialog.alert({
        title: '测评已结束',
        message: '老师已结束本次测评，您输入的内容将无法提交',
        confirmButtonText: '知道了',
        confirmButtonColor: '#e74c3c',
        showCancelButton: false
      }).then(() => {
        this.showResult = true;
        this.resultTitle = '测评已结束';
        this.resultSubtitle = '老师已结束本次测评';
      });
    },
    
    // 显示认证错误
    showAuthError() {
      Toast.fail('登录状态已过期，请重新登录');
      setTimeout(() => {
        this.$router.push('/login');
      }, 1500);
    },
    
    // 显示保存状态
    showSavingStatus(status) {
      const statusMap = {
        saving: { icon: 'clock-o', color: '#f39c12', text: '保存中...' },
        saved: { icon: 'passed', color: '#2ecc71', text: '已保存' },
        error: { icon: 'warning-o', color: '#e74c3c', text: '保存失败' }
      };
      
      this.savingStatus = statusMap[status] || null;
      
      if (status !== 'saving') {
        setTimeout(() => {
          this.savingStatus = null;
        }, 2000);
      }
    },
    
    // 确认退出
    confirmExit() {
      if (this.hasUnsavedChanges) {
        Dialog.confirm({
          title: '退出确认',
          message: '您有未保存的答案，确定要退出吗？',
          confirmButtonText: '确定退出',
          cancelButtonText: '继续答题',
          confirmButtonColor: '#e74c3c'
        }).then(() => {
          this.exitAssessment();
        }).catch(() => {
          // 用户取消
        });
      } else {
        Dialog.confirm({
          title: '退出确认',
          message: '确定要退出测评吗？下次进入参数将随机生成',
          confirmButtonText: '确定退出',
          cancelButtonText: '继续答题',
          confirmButtonColor: '#e74c3c'
        }).then(() => {
          this.stopPolling();
          this.stopSwitchMonitoring();
          this.$router.replace('/');
        }).catch(() => {
          // 用户取消
        });
      }
    },
    
    // 退出测评
    exitAssessment() {
      this.stopPolling();
      this.stopSwitchMonitoring();
      this.$router.go(-1);
    },
    
    // 返回首页
    backToHome() {
      this.$router.push('/');
    }
  }
};
</script>

<style scoped>
.quick-assessment-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4edf9 100%);
  min-height: 100vh;
  position: relative;
}

/* 固定头部 - 优化配色 */
.fixed-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background: linear-gradient(135deg, #1a5fb4 0%, #2ecc71 100%);
  box-shadow: 0 2px 10px rgba(26, 95, 180, 0.3);
}

/* 导航栏样式 */
.app-nav-bar {
  background: transparent !important;
}

::v-deep .app-nav-bar .van-nav-bar__title,
::v-deep .app-nav-bar .van-nav-bar__text,
::v-deep .app-nav-bar .van-icon {
  color: white !important;
  font-weight: 500;
}

.assessment-status {
  min-width: 60px;
  text-align: right;
}

/* 加载状态 */
.loading-overlay {
  position: fixed;
  top: 110px;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

/* 加入测评页面 */
.join-container {
  padding: 20px;
  padding-top: 120px;
  text-align: center;
}

.join-header {
  margin-bottom: 40px;
}

.join-title {
  margin: 16px 0 8px;
  font-size: 24px;
  font-weight: bold;
  color: #1a5fb4;
}

.join-subtitle {
  font-size: 14px;
  color: #7f8c8d;
  margin-bottom: 8px;
}

.join-form {
  margin-bottom: 30px;
}

.access-code-input {
  margin-bottom: 12px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.join-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
}

.join-actions {
  margin-bottom: 30px;
}

.join-button {
  width: 100%;
  height: 48px;
  font-weight: 600;
  font-size: 16px;
}

.join-button .van-icon {
  margin-right: 8px;
}

.join-footer {
  font-size: 12px;
  color: #bdc3c7;
  line-height: 1.5;
}

/* 测评内容区域 */
.assessment-content {
  padding: 16px;
  padding-bottom: 120px;
  max-width: 100%;
  overflow-x: hidden;
}

/* 题目头部 */
.question-header {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.question-status {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.question-order {
  font-size: 18px;
  font-weight: bold;
  color: #1a5fb4;
}

.question-right-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.question-score {
  background: linear-gradient(135deg, #2ecc71 0%, #27ae60 100%);
  color: white;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(46, 204, 113, 0.3);
}

.question-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.question-blanks {
  font-size: 13px;
  color: #5d6d7e;
  font-weight: 500;
}

.knowledge-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

/* 题目内容 */
.question-content {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.random-params-tip {
  display: flex;
  align-items: center;
  background: rgba(52, 152, 219, 0.1);
  border: 1px solid rgba(52, 152, 219, 0.2);
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 16px;
  font-size: 13px;
}

.random-params-tip .van-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.random-params-tip span {
  color: #1a5fb4;
  font-weight: 500;
}

.assessment-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #5d6d7e;
}

.info-item .van-icon {
  flex-shrink: 0;
}

.switch-count {
  margin-left: auto;
  font-size: 12px;
  color: #e74c3c;
  font-weight: 500;
  background: rgba(231, 76, 60, 0.1);
  padding: 2px 8px;
  border-radius: 10px;
}

.question-text {
  font-size: 16px;
  line-height: 1.6;
  color: #2c3e50;
  margin-bottom: 20px;
  min-height: 60px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #eaeaea;
}

.question-image {
  margin: 16px 0;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e0e0e0;
}

.question-image .van-image {
  width: 100%;
  height: auto;
  max-height: 300px;
  object-fit: contain;
}

/* 参数展示 */
.parameters-section {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 20px;
  border-left: 3px solid #1a5fb4;
  border: 1px solid #e0e0e0;
  position: relative;
}

.parameters-header {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
  gap: 8px;
}

.parameters-header .van-icon {
  margin-right: 6px;
}

.parameters-header span {
  font-size: 14px;
  font-weight: 600;
  color: #1a5fb4;
}

.new-params-tag {
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}

.parameters-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  width: 85%;
}

.parameter-item {
  display: flex;
  align-items: center;
  background: white;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  flex: 1;
  min-width: calc(50% - 5px);
  transition: all 0.2s ease;
}

.parameter-item:hover {
  transform: translateY(-1px);
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.1);
}

.param-name {
  color: #5d6d7e;
  margin-right: 4px;
  font-weight: 600;
  font-size: 13px;
}

.param-value {
  color: #1a5fb4;
  font-weight: bold;
  font-size: 15px;
}

/* 答案输入区域 */
.answer-section {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.answer-header {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.answer-header .van-icon {
  margin-right: 8px;
}

.answer-header span {
  font-size: 16px;
  font-weight: 600;
  color: #1a5fb4;
}

.answer-note {
  font-size: 13px;
  color: #7f8c8d;
  margin-left: 8px;
}

.answer-inputs {
  margin-bottom: 16px;
}

.multiple-answers .answer-item {
  margin-bottom: 12px;
}

.answer-item:last-child {
  margin-bottom: 0;
}

::v-deep .van-field {
  border: 2px solid #f0f0f0;
  border-radius: 10px;
  transition: all 0.3s ease;
  background: #f8f9fa;
}

::v-deep .van-field__control {
  font-size: 16px;
  color: #2c3e50;
  min-height: 28px;
  margin-left: 12px;
}

::v-deep .answer-input-active .van-field {
  border-color: #1a5fb4;
  box-shadow: 0 0 0 2px rgba(26, 95, 180, 0.15);
  background: white;
}

::v-deep .van-field--disabled {
  background-color: #f5f5f5;
  opacity: 0.7;
}

.blank-label {
  min-width: 40px;
  font-weight: 600;
  color: #1a5fb4;
  font-size: 14px;
  margin-right: 10px;
}

/* 保存状态 */
.save-status {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
  background: #f8f9fa;
  border-radius: 8px;
  margin-top: 10px;
  border: 1px solid #e0e0e0;
}

.save-status .van-icon {
  margin-right: 6px;
}

.save-status span {
  font-size: 12px;
  color: #5d6d7e;
  font-weight: 500;
}

/* 底部操作按钮 */
.action-buttons {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: white;
  padding: 16px;
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.1);
  z-index: 100;
  border-top: 1px solid #e0e0e0;
  display: flex;
  gap: 12px;
}

.save-button,
.submit-button {
  flex: 1;
  height: 48px;
  font-weight: 600;
  font-size: 15px;
}

.save-button {
  background: #f8f9fa;
  color: #5d6d7e;
  border: 1px solid #e0e0e0;
}

.save-button .van-icon {
  margin-right: 6px;
}

.submit-button {
  background: linear-gradient(to right, #1a5fb4, #2ecc71);
  color: white;
  border: none;
  box-shadow: 0 2px 8px rgba(26, 95, 180, 0.3);
}

.submit-button .van-icon {
  margin-left: 6px;
}

/* 结果展示 */
.result-container {
  padding: 16px;
  padding-top: 120px;
  padding-bottom: 20px;
  text-align: center;
}

.result-header {
  margin-bottom: 32px;
  padding-top: 20px;
}

.result-title {
  margin: 16px 0 8px;
  font-size: 24px;
  font-weight: bold;
  color: #1a5fb4;
}

.result-subtitle {
  font-size: 15px;
  color: #7f8c8d;
}

.result-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 24px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.card-title {
  text-align: left;
  margin: 0 0 16px;
  font-size: 18px;
  color: #1a5fb4;
  font-weight: 600;
}

.result-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.info-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.info-item .van-icon {
  margin-right: 10px;
  flex-shrink: 0;
}

.info-label {
  flex: 1;
  text-align: left;
  font-size: 13px;
  color: #5d6d7e;
  font-weight: 500;
}

.info-value {
  font-size: 14px;
  font-weight: 600;
  color: #1a5fb4;
}

.info-value .score-high {
  color: #2ecc71;
  font-weight: bold;
}

.info-value .score-medium {
  color: #f39c12;
  font-weight: bold;
}

.info-value .score-low {
  color: #e74c3c;
  font-weight: bold;
}

.info-value .score-very-low {
  color: #c0392b;
  font-weight: bold;
}

/* 详细答案对比 */
.answer-details {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #e0e0e0;
}

.details-title {
  text-align: left;
  margin: 0 0 16px;
  font-size: 16px;
  color: #1a5fb4;
  font-weight: 600;
}

.details-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-item {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
  border: 2px solid transparent;
  transition: all 0.3s ease;
}

.detail-item.correct {
  border-color: #2ecc71;
  background: rgba(46, 204, 113, 0.05);
}

.detail-item.incorrect {
  border-color: #e74c3c;
  background: rgba(231, 76, 60, 0.05);
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.detail-index {
  font-size: 14px;
  font-weight: 600;
  color: #1a5fb4;
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.detail-label {
  font-size: 13px;
  color: #5d6d7e;
  font-weight: 500;
  min-width: 70px;
  text-align: right;
}

.detail-value {
  flex: 1;
  font-size: 14px;
  font-weight: 500;
  word-break: break-all;
}

.student-answer {
  color: #e74c3c;
  font-weight: bold;
}

.correct-answer {
  color: #2ecc71;
  font-weight: bold;
}

.result-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.result-button {
  width: 100%;
  height: 48px;
  font-weight: 600;
}

/* 响应式布局 */
@media (max-width: 480px) {
  .assessment-content {
    padding: 12px;
    padding-bottom: 120px;
  }
  
  .question-header,
  .question-content,
  .answer-section {
    padding: 14px;
  }
  
  .question-order {
    font-size: 17px;
  }
  
  .question-text {
    font-size: 15px;
    padding: 12px;
  }
  
  .parameter-item {
    min-width: 100%;
  }
  
  .action-buttons {
    padding: 12px;
  }
  
  .save-button,
  .submit-button {
    height: 44px;
    font-size: 14px;
  }
}

@media (max-width: 360px) {
  .question-order {
    font-size: 16px;
  }
  
  .question-text {
    font-size: 14px;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .save-button,
  .submit-button {
    width: 100%;
  }
}

/* 动画效果 */
.parameter-item,
.detail-item {
  transition: all 0.3s ease;
}

.parameter-item:active,
.detail-item:active {
  transform: scale(0.98);
}

/* 滚动条美化 */
.assessment-content::-webkit-scrollbar {
  width: 4px;
}

.assessment-content::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.assessment-content::-webkit-scrollbar-thumb {
  background: #1a5fb4;
  border-radius: 2px;
}

.assessment-content::-webkit-scrollbar-thumb:hover {
  background: #154b8c;
}
</style>

<!-- 全局KaTeX样式 -->
<style>
/* 自定义KaTeX样式 */
.katex {
  text-rendering: auto;
  font: normal 1.21em KaTeX_Main, Times New Roman, serif;
  line-height: 1.2;
  text-indent: 0;
  text-rendering: auto;
}

.katex-display::-webkit-scrollbar {
  display: none !important;
}

.katex-display .katex-html {
  overflow-x: hidden !important;
  overflow-y: hidden !important;
}

.katex-html::-webkit-scrollbar {
  display: none !important;
}

.katex * {
  border-color: currentColor;
  -ms-high-contrast-adjust: none !important;
}

.katex-display > .katex {
  max-width: 100%;
  text-align: center;
}

.katex-display > .katex > .katex-html {
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  padding-left: 2px;
  padding-right: 2px;
  white-space: nowrap;
}

.katex.katex-display {
  display: block;
  text-align: center;
  margin: 1em 0;
  overflow: auto hidden;
}

.katex.katex-display .katex {
  display: inline-block;
  text-align: initial;
}

.katex:not(.katex-display) .katex-html {
  display: inline-block;
}

/* LaTeX错误样式 */
.latex-error {
  color: #f56c6c;
  background-color: #fef0f0;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px dashed #fbc4c4;
  font-family: 'Courier New', monospace;
  font-size: 0.9em;
  margin: 0 2px;
  display: inline-block;
  cursor: help;
}

.latex-error:hover {
  background-color: #fde2e2;
}
</style>

<!-- 添加LaTeX字体样式 -->
<style>
@font-face {
  font-family: 'KaTeX_Main';
  src: url('https://cdn.jsdelivr.net/npm/katex@0.13.24/dist/fonts/KaTeX_Main-Regular.woff2') format('woff2');
  font-weight: normal;
  font-style: normal;
}

@font-face {
  font-family: 'KaTeX_Math';
  src: url('https://cdn.jsdelivr.net/npm/katex@0.13.24/dist/fonts/KaTeX_Math-Italic.woff2') format('woff2');
  font-weight: normal;
  font-style: italic;
}
</style>