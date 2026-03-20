<template>
  <div class="exam-taking-page">
    <!-- 固定在顶部的导航栏 -->
    <div class="fixed-header">
      <van-nav-bar
        :title="examTitle"
        left-text="退出答题"
        left-arrow
        @click-left="confirmExit"
        class="app-nav-bar"
      >
        <template #right>
          <div class="time-display">
            <span 
              v-if="!isUnlimitedTime && timeInfo.time_remaining_seconds !== null && !showResult" 
              class="countdown-text"
              :class="{ 
                'countdown-warning': timeInfo.time_remaining_seconds <= 60,
                'countdown-danger': timeInfo.time_remaining_seconds <= 10
              }"
            >
              {{ formatTime(timeInfo.time_remaining_seconds) }}
            </span>
            <span v-else class="time-unlimited">不限时</span>
          </div>
        </template>
      </van-nav-bar>
      
      <!-- 进度条 -->
      <div class="exam-progress-bar">
        <van-progress 
          :percentage="((currentIndex + 1) / questions.length * 100).toFixed(2) " 
          stroke-width="4" 
          color="#E6A23C"
          track-color="rgba(255, 255, 255, 0.3)"
        />
        <div class="progress-text">
          <span>{{ currentIndex + 1 }}/{{ questions.length }}</span>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div class="loading-overlay" v-if="loading">
      <van-loading size="24px" color="#3498db" vertical>正在加载题目...</van-loading>
    </div>

    <!-- 题目展示区域 -->
    <div class="exam-content" v-if="!loading && currentQuestion && !showResult" :style="contentStyle">
      <!-- 题目头部信息 -->
      <div class="question-header">
        <div class="question-status">
          <span class="question-order">第{{ currentQuestion.order }}题</span>
          <div class="question-right-info">
            <van-tag 
              :type="currentQuestion.question_type === 1 ? 'primary' : 'warning'" 
              size="medium"
            >
              {{ currentQuestion.question_type_display }}
            </van-tag>
            <span class="question-score">{{ currentQuestion.score }}分</span>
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
        <div class="random-params-tip" v-if="currentQuestion.is_random">
          <van-icon name="info-o" color="#3498db" size="14px" />
          <span>本题为随机参数题，每位同学题目参数不同</span>
        </div>
        <div class="random-params-tip" v-else v-show="false">
            <!-- 不加这个前面的蓝色显示框会出bug -->
        </div>

        <!-- 题目内容（包含LaTeX公式） -->
        <div class="question-text" ref="questionText"></div>
        <div class="question-text">
          <van-image style="margin: 0 auto;"
            fit="contain"
            :src="currentQuestion.question_image"
          />
        </div>
        
        <!-- 参数展示区域 -->
        <div class="parameters-section" v-if="currentQuestion.generated_parameters && Object.keys(currentQuestion.generated_parameters).length > 0">
          <div class="parameters-header">
            <van-icon name="setting-o" color="#3498db" size="14px" />
            <span>题目参数</span>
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
                :disabled="isExamEnded"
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
                  :disabled="isExamEnded"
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

      <!-- 底部导航按钮（左右布局） -->
      <div class="question-nav">
        <div class="nav-buttons">
          <van-button 
            round 
            type="default" 
            size="large"
            :disabled="currentIndex <= 0 || isExamEnded"
            @click="gotoPreviousQuestion"
            class="nav-button prev-button"
          >
            <van-icon name="arrow-left" />
            上一题
          </van-button>
          
          <van-button 
            round 
            type="primary" 
            size="large"
            @click="gotoNextQuestion"
            class="nav-button next-button"
            :disabled="isExamEnded"
          >
            {{ isLastQuestion ? '提交试卷' : '下一题' }}
            <van-icon name="arrow" />
          </van-button>
        </div>
      </div>

      <!-- 题目点选导航 -->
      <div class="question-dots-nav">
        <div class="dots-title">快速跳转</div>
        <div class="dots-container">
          <div 
            v-for="(question, index) in questions" 
            :key="index"
            class="question-dot"
            :class="{
              'dot-current': index === currentIndex,
              'dot-answered': question.answer_status === 1 || question.answer_status === 2,
              'dot-visited': question.started_at,
              'dot-skipped': question.started_at && question.answer_status === 0
            }"
            @click="gotoQuestion(index)"
            :title="`第${question.order}题 - ${getDotStatusText(question)}`"
          >
            {{ index + 1 }}
          </div>
        </div>
      </div>
    </div>

    <!-- 结果展示页面 -->
    <div class="result-container" v-if="showResult" :style="contentStyle">
      <div class="result-header">
        <van-icon name="passed" color="#2ecc71" size="48px" />
        <h2 class="result-title">提交成功！</h2>
        <p class="result-subtitle">您的试卷已成功提交</p>
      </div>
      
      <div class="result-card">
        <h3 class="card-title">考试信息</h3>
        <div class="result-info">
          <div class="info-item">
            <van-icon name="description" color="#3498db" size="16px" />
            <span class="info-label">试卷名称</span>
            <span class="info-value">{{ examTitle }}</span>
          </div>
          <div class="info-item">
            <van-icon name="clock-o" color="#3498db" size="16px" />
            <span class="info-label">答题用时</span>
            <span class="info-value">{{ formatDuration(usedTime) }}</span>
          </div>
          <div class="info-item">
            <van-icon name="todo-list-o" color="#3498db" size="16px" />
            <span class="info-label">题目数量</span>
            <span class="info-value">{{ questions.length }}题</span>
          </div>
          <div class="info-item">
            <van-icon name="completed" color="#3498db" size="16px" />
            <span class="info-label">已答题目</span>
            <span class="info-value">{{ answeredCount }}题</span>
          </div>
        </div>
      </div>
      
      <div class="result-actions">
        <van-button 
          round 
          type="primary" 
          size="large"
          @click="viewExamResult"
          class="result-button"
        >
          查看答题详情
        </van-button>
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
  Progress,
  Field,
  Dialog,
  Toast,
  Notify,
  Image
} from 'vant';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default {
  name: 'ExamQuestionShow',
  components: {
    [NavBar.name]: NavBar,
    [Icon.name]: Icon,
    [Tag.name]: Tag,
    [Button.name]: Button,
    [Loading.name]: Loading,
    [Progress.name]: Progress,
    [Field.name]: Field,
    [Image.name]: Image
  },
  data() {
    return {
      examRecordId: null,
      examId: null,
      examTitle: '',
      loading: true,
      showResult: false,
      
      // 考试信息
      questions: [],
      currentIndex: 0,
      currentAnswers: [],
      
      // 时间信息
      timeInfo: {
        time_limit: 0,
        is_unlimited_time: false,
        time_remaining_seconds: null,
        exam_end_time: null,
        elapsed_seconds: 0,
        start_time: null
      },
      timerInterval: null,
      usedTime: 0,
      startTime: null,
      
      // 状态相关
      savingStatus: null,
      hasUnsavedChanges: false,
      isExamEnded: false,
      isExamExpired: false,
      
      // 样式相关
      contentStyle: {
        paddingTop: '110px'
      }
    };
  },
  computed: {
    currentQuestion() {
      return this.questions[this.currentIndex] || null;
    },
    
    isLastQuestion() {
      return this.currentIndex >= this.questions.length - 1;
    },
    
    answeredCount() {
      return this.questions.filter(q => q.answer_status === 1 || q.answer_status === 2).length;
    },
    
    totalScore() {
      return this.questions.reduce((sum, q) => sum + q.score, 0);
    },
    
    isUnlimitedTime() {
      return this.timeInfo.is_unlimited_time;
    }
  },
  mounted() {
    this.examRecordId = this.$route.params.exam_record_id || this.$route.query.exam_record_id;
    this.examId = this.$route.params.exam_id || this.$route.query.exam_id;
    this.examTitle = this.$route.query.title || '正在答题';
    
    if (!this.examRecordId) {
      Toast.fail('考试记录ID不能为空');
      this.$router.go(-1);
      return;
    }
    
    this.loadQuestions();
  },
  beforeDestroy() {
    this.clearTimer();
  },
  methods: {
    async loadQuestions() {
      this.loading = true;
      
      try {
        const response = await this.$axios.get(`/student-exam/get-questions/${this.examRecordId}`);
        
        if (response.data.success) {
          const data = response.data.data;
          this.questions = data.questions || [];
          this.timeInfo = data.time_info || {};
          this.examTitle = data.exam_title || this.examTitle;
          
          // 检查考试是否已结束
          this.checkExamEnded();
          
          // 记录开始时间
          this.startTime = new Date(this.timeInfo.start_time || new Date());
          this.usedTime = this.timeInfo.elapsed_seconds || 0;
          
          // 初始化所有题目的答案数组
          this.questions.forEach(question => {
            if (question.student_answers && question.student_answers.length > 0) {
              this.$set(question, '_answers', [...question.student_answers]);
            } else {
              this.$set(question, '_answers', new Array(question.blank_count || 1).fill(''));
            }
          });
          
          // 跳转到第一个未答的题目
          const firstUnanswered = this.questions.findIndex(q => q.answer_status === 0);
          if (firstUnanswered !== -1) {
            this.currentIndex = firstUnanswered;
          }
          
          // 加载当前题目的答案
          this.loadCurrentAnswers();
          
          // 开始计时器
          this.startTimer();
          
          // 如果考试已结束，显示强制交卷弹窗
          if (this.isExamExpired) {
            this.showForceSubmitDialog('考试时间已结束');
          }
        } else {
          Toast.fail(response.data.message || '加载题目失败');
          this.$router.go(-1);
        }
      } catch (error) {
        console.error('加载题目失败:', error);
        Toast.fail('网络错误，请稍后重试');
        this.$router.go(-1);
      } finally {
        this.loading = false;
        this.$nextTick(() => {
          this.renderQuestion();
        });
      }
    },
    
    checkExamEnded() {
      // 检查考试是否已结束
      if (this.timeInfo.time_remaining_seconds !== null) {
        if (this.timeInfo.time_remaining_seconds <= 0) {
          this.isExamExpired = true;
          this.isExamEnded = true;
        }
      }
      
      // 检查是否有截止时间且已超过
      if (this.timeInfo.exam_end_time) {
        const endTime = new Date(this.timeInfo.exam_end_time);
        const now = new Date();
        if (now > endTime) {
          this.isExamExpired = true;
          this.isExamEnded = true;
        }
      }
    },
    
    loadCurrentAnswers() {
      if (this.currentQuestion) {
        this.currentAnswers = [...(this.currentQuestion._answers || [])];
        this.hasUnsavedChanges = false;
      }
    },
    
    renderQuestion() {
      const element = this.$refs.questionText;
      if (!element || !this.currentQuestion) return;
      
      let content = this.currentQuestion.content || '';
      
      if (this.currentQuestion.generated_parameters && this.currentQuestion.is_random) {
        content = this.replaceParameters(content, this.currentQuestion.generated_parameters);
      }
      
      content = this.renderQuestionContent(content);
      
      element.innerHTML = content;
    },
    
    renderQuestionContent(content) {
      let result = content || '';
      
      result = result.replace(/_{6}/g, 
        '<span class="blank-highlight">__________</span>');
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
        Object.keys(entities).forEach(entity => {
          const marker = `__HTML_ENTITY_${Object.keys(tempMarkers).length}__`;
          tempMarkers[marker] = entities[entity];
          content = content.replace(new RegExp(entity, 'g'), marker);
        });
        
        const patterns = [
          {
            regex: /\$\$([\s\S]*?)\$\$/g,
            displayMode: true
          },
          {
            regex: /(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g,
            displayMode: false
          },
          {
            regex: /\\\[([\s\S]*?)\\\]/g,
            displayMode: true
          },
          {
            regex: /\\\(([\s\S]*?)\\\)/g,
            displayMode: false
          },
          {
            regex: /\\begin\{equation\}([\s\S]*?)\\end\{equation\}/g,
            displayMode: true
          },
          {
            regex: /\\begin\{align\}([\s\S]*?)\\end\{align\}/g,
            displayMode: true
          }
        ];
        
        let result = content;
        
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
              Object.keys(tempMarkers).forEach(marker => {
                match = match.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
              });
              return this.wrapLatexError(match, error);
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
    
    onAnswerInput() {
      if (this.isExamEnded) return;
      
      this.hasUnsavedChanges = true;
      
      if (this.currentQuestion) {
        this.currentQuestion.started_at = this.currentQuestion.started_at || new Date().toISOString();
      }
    },
    
    async saveCurrentAnswer() {
      if (!this.currentQuestion || !this.hasUnsavedChanges || this.isExamEnded) {
        this.showSavingStatus('saved');
        return true;
      }
      
      this.showSavingStatus('saving');
      
      try {
        const response = await this.$axios.post('/student-exam/save-answer', {
          exam_record_id: this.examRecordId,
          answers: [
            {
              question_id: this.currentQuestion.exam_answer_id,
              student_answers: this.currentAnswers
            }
          ]
        });
        
        if (response.data.success) {
          this.showSavingStatus('saved');
          this.$set(this.currentQuestion, '_answers', [...this.currentAnswers]);
          this.currentQuestion.answer_status = 1;
          this.hasUnsavedChanges = false;
          return true;
        } else {
          this.showSavingStatus('error');
          Toast.fail(response.data.message || '保存答案失败');
          return false;
        }
      } catch (error) {
        console.error('保存答案失败:', error);
        this.showSavingStatus('error');
        Toast.fail('网络错误，保存答案失败');
        return false;
      }
    },
    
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
    
    startTimer() {
      // 如果没有剩余时间，不启动计时器
      if (this.timeInfo.time_remaining_seconds === null || this.timeInfo.time_remaining_seconds <= 0) {
        return;
      }
      
      this.timerInterval = setInterval(() => {
        if (this.timeInfo.time_remaining_seconds > 0) {
          this.timeInfo.time_remaining_seconds--;
          this.usedTime++;
          
          // 检查剩余时间提醒
          this.checkTimeRemaining();
          
          // 如果时间到了，自动提交
          if (this.timeInfo.time_remaining_seconds <= 0) {
            this.clearTimer();
            this.onTimeFinish();
          }
        }
      }, 1000);
    },
    
    checkTimeRemaining() {
      const remainingSeconds = this.timeInfo.time_remaining_seconds;
      
      // 最后60秒提醒
      if (remainingSeconds === 60) {
        Notify({
          type: 'warning',
          message: '考试还剩1分钟，请尽快完成答题！',
          duration: 5000
        });
      }
      
      // 最后10秒提醒
      if (remainingSeconds <= 10 && remainingSeconds > 0) {
        Notify({
          type: 'danger',
          message: `考试还剩${remainingSeconds}秒！`,
          duration: 1000
        });
      }
    },
    
    onTimeFinish() {
      this.isExamEnded = true;
      this.showForceSubmitDialog('考试时间到，请提交试卷');
    },
    
    clearTimer() {
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
    },
    
    formatTime(seconds) {
      if (seconds <= 0) return '00:00';
      
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      
      if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      } else {
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
      }
    },
    
    async gotoPreviousQuestion() {
      if (this.currentIndex <= 0 || this.isExamEnded) return;
      
      const saved = await this.saveCurrentAnswer();
      
      if (!saved) {
        const confirm = await new Promise(resolve => {
          Dialog.confirm({
            title: '保存失败',
            message: '当前题目的答案保存失败，是否继续切换题目？',
            confirmButtonText: '继续切换',
            cancelButtonText: '留在当前',
            confirmButtonColor: '#3498db'
          }).then(() => resolve(true)).catch(() => resolve(false));
        });
        
        if (!confirm) {
          return;
        }
      }
      
      this.currentIndex--;
      this.loadCurrentAnswers();
      this.$nextTick(() => {
        this.renderQuestion();
      });
    },
    
    async gotoNextQuestion() {
      if (this.isLastQuestion) {
        await this.saveCurrentAnswer();
        this.showSubmitConfirm('您确定要提交试卷吗？');
      } else {
        const saved = await this.saveCurrentAnswer();
        
        if (!saved) {
          const confirm = await new Promise(resolve => {
            Dialog.confirm({
              title: '保存失败',
              message: '当前题目的答案保存失败，是否继续切换题目？',
              confirmButtonText: '继续切换',
              cancelButtonText: '留在当前',
              confirmButtonColor: '#3498db'
            }).then(() => resolve(true)).catch(() => resolve(false));
          });
          
          if (!confirm) {
            return;
          }
        }
        
        this.currentIndex++;
        this.loadCurrentAnswers();
        this.$nextTick(() => {
          this.renderQuestion();
        });
      }
    },
    
    async gotoQuestion(index) {
      if (index >= 0 && index < this.questions.length && index !== this.currentIndex && !this.isExamEnded) {
        const saved = await this.saveCurrentAnswer();
        
        if (!saved) {
          const confirm = await new Promise(resolve => {
            Dialog.confirm({
              title: '保存失败',
              message: '当前题目的答案保存失败，是否继续切换题目？',
              confirmButtonText: '继续切换',
              cancelButtonText: '留在当前',
              confirmButtonColor: '#3498db'
            }).then(() => resolve(true)).catch(() => resolve(false));
          });
          
          if (!confirm) {
            return;
          }
        }
        
        this.currentIndex = index;
        this.loadCurrentAnswers();
        this.$nextTick(() => {
          this.renderQuestion();
        });
      }
    },
    
    showSubmitConfirm(message) {
      Dialog.confirm({
        title: '提交确认',
        message: message + `\n\n已完成: ${this.answeredCount}题\n未完成: ${this.questions.length - this.answeredCount}题\n总分数: ${this.totalScore}分\n\n提交后将无法继续修改答案`,
        confirmButtonText: '确认提交',
        cancelButtonText: '继续答题',
        confirmButtonColor: '#3498db'
      }).then(() => {
        this.submitExam();
      }).catch(() => {
        // 用户取消，不做任何操作
      });
    },
    
    showForceSubmitDialog(message) {
      Dialog.alert({
        title: '考试结束',
        message: message + `\n\n已完成: ${this.answeredCount}题\n未完成: ${this.questions.length - this.answeredCount}题\n总分数: ${this.totalScore}分\n\n请立即提交试卷，否则没有成绩记录！`,
        confirmButtonText: '提交试卷',
        confirmButtonColor: '#e74c3c',
        showCancelButton: false
      }).then(() => {
        this.submitExam();
      });
    },
    
    confirmExit() {
      Dialog.confirm({
        title: '退出确认',
        message: '确定要退出答题吗？您的答题进度会自动保存，您可以稍后继续，但是在您离开期间考试倒计时不会暂停',
        confirmButtonText: '确定退出',
        cancelButtonText: '继续答题',
        confirmButtonColor: '#e74c3c'
      }).then(() => {
        this.exitExam();
      }).catch(() => {
        // 用户取消，不做任何操作
      });
    },
    
    async submitExam() {
      Toast.loading({
        message: '正在提交试卷...',
        forbidClick: true,
        duration: 0
      });
      
      try {
        await this.saveCurrentAnswer();
        
        const response = await this.$axios.post('/student-exam/submit-exam', {
          exam_record_id: this.examRecordId
        });
        
        Toast.clear();
        
        if (response.data.success) {
          this.showResult = true;
          this.clearTimer();
          this.$router.replace(`/exam-result?exam_record_id=${this.examRecordId}`);
        } else {
          Toast.fail(response.data.message || '提交失败');
        }
      } catch (error) {
        console.error('提交试卷失败:', error);
        Toast.fail('网络错误，提交失败');
      }
    },
    
    async exitExam() {
      await this.saveCurrentAnswer();
      this.$router.push(`/exam-start?exam_id=${this.examId}`);
    },
    
    viewExamResult() {
      this.$router.push({
        path: `/exam-result-detail`,
        query: {
          examRecordId: this.examRecordId
        }
      });
    },
    
    backToHome() {
      this.$router.push('/');
    },
    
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
    
    getDotStatusText(question) {
      if (question.answer_status === 1 || question.answer_status === 2) {
        return '已作答';
      } else if (question.started_at) {
        return '已开始';
      } else {
        return '未开始';
      }
    },
    
    formatDuration(seconds) {
      if (!seconds) return '0秒';
      
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      
      if (hours > 0) {
        return `${hours}小时${minutes}分钟`;
      } else if (minutes > 0) {
        return `${minutes}分钟${secs}秒`;
      } else {
        return `${secs}秒`;
      }
    }
  }
};
</script>

<style scoped>
.exam-taking-page {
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

.time-display {
  min-width: 70px;
  text-align: right;
}

.countdown-text {
  color: white;
  font-weight: bold;
  font-size: 14px;
  font-family: monospace;
  background: rgba(0, 0, 0, 0.2);
  padding: 3px 8px;
  border-radius: 6px;
  display: inline-block;
  transition: all 0.3s ease;
}

.countdown-warning {
  color: #f39c12 !important;
  background: rgba(243, 156, 18, 0.3) !important;
  animation: pulse 1s infinite;
}

.countdown-danger {
  color: #e74c3c !important;
  background: rgba(231, 76, 60, 0.3) !important;
  animation: blink 1s infinite;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.7; }
  100% { opacity: 1; }
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.time-unlimited {
  color: white;
  font-size: 12px;
  opacity: 0.9;
  background: rgba(0, 0, 0, 0.2);
  padding: 3px 8px;
  border-radius: 6px;
  display: inline-block;
}

/* 进度条 */
.exam-progress-bar {
  padding: 0 16px 12px 16px;
  background: transparent;
  position: relative;
}

.exam-progress-bar .van-progress {
  margin-bottom: 6px;
}

.progress-text {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.95);
  font-weight: 500;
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

/* 考试内容区域 */
.exam-content {
  padding: 16px;
  padding-bottom: 140px;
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

/* LaTeX公式样式 */
::v-deep .katex {
  font-size: 1.1em !important;
}

::v-deep .katex-display {
  display: block !important;
  text-align: center;
  margin: 1em 0 !important;
  padding: 0.8em 1em !important;
  background-color: rgba(52, 152, 219, 0.05) !important;
  border-radius: 8px;
  border-left: 4px solid #3498db;
  overflow-x: auto;
  overflow-y: hidden;
}

::v-deep .katex-html {
  overflow-x: auto !important;
  overflow-y: hidden !important;
  padding: 0.2em 0 !important;
  display: inline-block !important;
  position: relative;
  top: 8px;
}

::v-deep .katex .sqrt {
  font-size: 1.1em !important;
}

::v-deep .katex .sqrt > .sqrt-sign {
  font-size: 1.1em !important;
}

::v-deep .katex .mop {
  font-size: 1.1em !important;
}

::v-deep .katex .brace {
  font-size: 1.1em !important;
}

::v-deep .param-highlight {
  display: inline-block;
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  margin: 0 2px;
  font-weight: bold;
  font-size: 0.95em;
  box-shadow: 0 1px 3px rgba(243, 156, 18, 0.3);
}

/* 参数展示 */
.parameters-section {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 20px;
  border-left: 3px solid #1a5fb4;
  border: 1px solid #e0e0e0;
}

.parameters-header {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.parameters-header .van-icon {
  margin-right: 6px;
}

.parameters-header span {
  font-size: 14px;
  font-weight: 600;
  color: #1a5fb4;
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
  min-height: 24px;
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

/* 底部导航按钮 */
.question-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: white;
  padding: 16px;
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.1);
  z-index: 100;
  border-top: 1px solid #e0e0e0;
}

.nav-buttons {
  display: flex;
  gap: 12px;
}

.nav-button {
  flex: 1;
  height: 48px;
  font-weight: 600;
  font-size: 15px;
}

.prev-button {
  background: #f8f9fa;
  color: #5d6d7e;
  border: 1px solid #e0e0e0;
}

.prev-button .van-icon {
  margin-right: 6px;
}

.next-button {
  background: linear-gradient(to right, #1a5fb4, #2ecc71);
  color: white;
  border: none;
  box-shadow: 0 2px 8px rgba(26, 95, 180, 0.3);
}

.next-button .van-icon {
  margin-left: 6px;
}

/* 题目点选导航 */
.question-dots-nav {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-top: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.dots-title {
  font-size: 14px;
  font-weight: 600;
  color: #1a5fb4;
  margin-bottom: 12px;
  text-align: center;
}

.dots-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.question-dot {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f0f0;
  color: #7f8c8d;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  user-select: none;
  flex-shrink: 0;
  border: 2px solid transparent;
}

.question-dot:hover {
  transform: scale(1.1);
}

.question-dot.dot-current {
  background: linear-gradient(135deg, #1a5fb4 0%, #2ecc71 100%);
  color: white;
  box-shadow: 0 2px 8px rgba(26, 95, 180, 0.4);
  border-color: white;
}

.question-dot.dot-answered {
  background: #2ecc71;
  color: white;
  border-color: white;
}

.question-dot.dot-visited {
  background: #409EFF;
  color: white;
  border-color: white;
}

.question-dot.dot-skipped {
  background: #f39c12;
  color: white;
  border-color: white;
}

/* 结果展示 */
.result-container {
  padding: 16px;
  padding-top: 110px;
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

.result-actions .van-button--primary {
  background: linear-gradient(to right, #1a5fb4, #2ecc71);
  border: none;
  box-shadow: 0 2px 8px rgba(26, 95, 180, 0.3);
}

/* 响应式布局 */
@media (max-width: 480px) {
  .exam-content {
    padding: 12px;
    padding-bottom: 140px;
  }
  
  .question-header,
  .question-content,
  .answer-section,
  .question-dots-nav {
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
  
  .question-dot {
    width: 32px;
    height: 32px;
    font-size: 13px;
  }
  
  .countdown-text,
  .time-unlimited {
    font-size: 12px;
    padding: 2px 6px;
  }
}

@media (max-width: 360px) {
  .question-order {
    font-size: 16px;
  }
  
  .question-text {
    font-size: 14px;
  }
  
  .nav-buttons {
    flex-direction: column;
  }
  
  .nav-button {
    width: 100%;
  }
  
  .question-dot {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }
}

@media (max-width: 320px) {
  .exam-content {
    padding: 10px;
    padding-bottom: 140px;
  }
  
  .question-header,
  .question-content,
  .answer-section,
  .question-dots-nav {
    padding: 12px;
  }
  
  .question-dot {
    width: 26px;
    height: 26px;
    font-size: 11px;
  }
}

/* 动画效果 */
.question-dot,
.nav-button,
.parameter-item {
  transition: all 0.3s ease;
}

.question-dot:active,
.nav-button:active {
  transform: scale(0.95);
}

/* 滚动条美化 */
.exam-content::-webkit-scrollbar {
  width: 4px;
}

.exam-content::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.exam-content::-webkit-scrollbar-thumb {
  background: #1a5fb4;
  border-radius: 2px;
}

.exam-content::-webkit-scrollbar-thumb:hover {
  background: #154b8c;
}
</style>

<!-- 全局KaTeX样式 -->
<style>
/* @import url('https://cdn.jsdelivr.net/npm/katex@0.13.24/dist/katex.min.css'); */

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