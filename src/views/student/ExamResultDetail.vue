<template>
  <div class="exam-detail-page">
    <!-- 固定头部 -->
    <div class="fixed-header">
      <van-nav-bar
        :title="examTitle"
        left-text="返回"
        left-arrow
        @click-left="back"
        class="app-nav-bar"
      >
        <template #right>
          <div class="exam-score" v-if="resultData && resultData.total_score !== undefined">
            <span class="score-value">{{ resultData.total_score }}</span>
            <span class="score-label">分</span>
          </div>
        </template>
      </van-nav-bar>
    </div>

    <!-- 加载状态 -->
    <div class="loading-overlay" v-if="loading">
      <van-loading size="24px" color="#3498db" vertical>正在加载答题详情...</van-loading>
    </div>

    <!-- 考试结果详情 -->
    <div class="exam-content" v-if="!loading && resultData" :style="contentStyle">
      <!-- 学生信息卡片 -->
      <div class="student-info-card" v-if="resultData.student_info">
        <div class="student-header">
          <van-icon name="user-circle-o" color="#3498db" size="24px" />
          <h3 class="student-name">{{ resultData.student_info.student_name }}</h3>
        </div>
        <div class="student-details">
          <div class="detail-item">
            <van-icon name="manager-o" color="#7f8c8d" size="14px" />
            <span>学号：{{ resultData.student_info.student_account }}</span>
          </div>
          <div class="detail-item">
            <van-icon name="friends-o" color="#7f8c8d" size="14px" />
            <span>班级：{{ resultData.student_info.class || '未设置' }}</span>
          </div>
          <div class="detail-item">
            <van-icon name="award-o" color="#7f8c8d" size="14px" />
            <span>年级：{{ resultData.student_info.grade || '未设置' }}</span>
          </div>
        </div>
      </div>

      <!-- 考试概览卡片 -->
      <div class="overview-card">
        <div class="overview-header">
          <van-icon name="bar-chart-o" color="#3498db" size="20px" />
          <h3 class="overview-title">考试概览</h3>
        </div>
        
        <div class="overview-content">
          <div class="overview-item">
            <div class="overview-value">{{ resultData.total_score }}</div>
            <div class="overview-label">得分</div>
          </div>
          <div class="overview-item">
            <div class="overview-value">{{ resultData.statistics.correct_count }}</div>
            <div class="overview-label">正确题数</div>
          </div>
          <div class="overview-item">
            <div class="overview-value">{{ resultData.statistics.partially_correct_count }}</div>
            <div class="overview-label">部分正确</div>
          </div>
          <div class="overview-item">
            <div class="overview-value">{{ resultData.statistics.incorrect_count }}</div>
            <div class="overview-label">错误题数</div>
          </div>
        </div>
        
        <div class="overview-footer">
          <div class="score-rate">
            <span>得分率：</span>
            <span class="rate-value">{{ resultData.statistics.score_rate }}%</span>
          </div>
          <div class="correct-rate">
            <span>正确率：</span>
            <span class="rate-value">{{ resultData.statistics.correct_rate }}%</span>
          </div>
        </div>
      </div>

      <!-- 题目列表 -->
      <div class="question-list">
        <div class="list-header">
          <van-icon name="description" color="#3498db" size="20px" />
          <h3 class="list-title">题目详情 ({{ resultData.question_results.length }}题)</h3>
        </div>
        
        <div class="question-items">
          <div 
            v-for="(question, index) in resultData.question_results" 
            :key="index"
            class="question-item"
            :class="{
              'question-correct': question.is_correct,
              'question-incorrect': !question.is_correct
            }"
            @click="viewQuestionDetail(question)"
          >
            <div class="item-header">
              <span class="item-order">第{{ question.order }}题</span>
              <div class="item-scores">
                <span class="item-score">{{ question.score }}分</span>
                <span 
                  class="item-student-score" 
                  :class="getScoreClass(question)"
                >
                  {{ question.student_score || 0 }}分
                </span>
              </div>
            </div>
            
            <div class="item-content">
              <div class="item-title">{{ question.title || '填空题' }}</div>
              <div class="item-meta">
                <van-tag 
                  size="mini" 
                  :type="getDifficultyType(question.difficulty)"
                  v-if="question.difficulty"
                >
                  {{ question.difficulty_display }}
                </van-tag>
                <span class="item-type">{{ question.question_type_display }}</span>
              </div>
              
              <!-- 知识点标签 -->
              <div class="knowledge-tags" v-if="question.knowledge_details && question.knowledge_details.length > 0">
                <van-tag
                  v-for="(knowledge, kIndex) in question.knowledge_details.slice(0, 2)"
                  :key="kIndex"
                  size="mini"
                  type="info"
                  class="more-tag-before"
                >
                  {{ knowledge.name }}
                </van-tag>
                <span 
                  v-if="question.knowledge_details.length > 2" 
                  class="more-tag"
                >
                  +{{ question.knowledge_details.length - 2 }}
                </span>
              </div>
            </div>
            
            <div class="item-footer">
              <van-tag 
                v-if="question.is_correct" 
                type="success" 
                size="mini"
              >
                <van-icon name="passed" />
                正确
              </van-tag>
              <van-tag 
                v-else 
                type="danger" 
                size="mini"
              >
                <van-icon name="close" />
                错误
              </van-tag>
              <van-icon name="arrow" class="item-arrow" />
            </div>
          </div>
        </div>
      </div>

      <!-- 知识点掌握情况 -->
      <div class="knowledge-mastery-card" v-if="resultData.statistics.knowledge_mastery && resultData.statistics.knowledge_mastery.length > 0">
        <div class="card-header">
          <van-icon name="bookmark-o" color="#2ecc71" size="20px" />
          <h3 class="card-title">知识点掌握情况</h3>
        </div>
        
        <div class="mastery-items">
          <div 
            v-for="(knowledge, index) in resultData.statistics.knowledge_mastery.slice(0, 5)" 
            :key="index"
            class="mastery-item"
          >
            <div class="mastery-info">
              <div class="knowledge-name">{{ knowledge.full_name }}</div>
              <div class="knowledge-stats">
                <span class="question-count">{{ knowledge.question_count }}题</span>
                <span class="score-rate">得分率：{{ knowledge.mastery_rate }}%</span>
              </div>
            </div>
            <div class="mastery-progress">
              <van-progress 
                :percentage="knowledge.mastery_rate" 
                stroke-width="8" 
                :color="getMasteryColor(knowledge.mastery_rate)"
                track-color="#f0f0f0"
              />
              <div class="mastery-level">{{ knowledge.mastery_level }}</div>
            </div>
          </div>
        </div>
        
        <div 
          class="view-more" 
          v-if="resultData.statistics.knowledge_mastery.length > 5"
          @click="showAllKnowledge = !showAllKnowledge"
        >
          {{ showAllKnowledge ? '收起' : `查看全部${resultData.statistics.knowledge_mastery.length}个知识点` }}
          <van-icon :name="showAllKnowledge ? 'arrow-up' : 'arrow-down'" />
        </div>
        
        <!-- 展开更多知识点 -->
        <div class="more-knowledge" v-if="showAllKnowledge">
          <div 
            v-for="(knowledge, index) in resultData.statistics.knowledge_mastery.slice(5)" 
            :key="index + 5"
            class="mastery-item"
          >
            <div class="mastery-info">
              <div class="knowledge-name">{{ knowledge.full_name }}</div>
              <div class="knowledge-stats">
                <span class="question-count">{{ knowledge.question_count }}题</span>
                <span class="score-rate">得分率：{{ knowledge.mastery_rate }}%</span>
              </div>
            </div>
            <div class="mastery-progress">
              <van-progress 
                :percentage="knowledge.mastery_rate" 
                stroke-width="8" 
                :color="getMasteryColor(knowledge.mastery_rate)"
                track-color="#f0f0f0"
              />
              <div class="mastery-level">{{ knowledge.mastery_level }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 难度分析卡片 -->
      <div class="difficulty-analysis-card" v-if="resultData.statistics.difficulty_score_stats">
        <div class="card-header">
          <van-icon name="chart-trending-o" color="#3498db" size="20px" />
          <h3 class="card-title">难度分析</h3>
        </div>
        
        <div class="difficulty-stats">
          <div 
            v-for="(stats, difficulty) in resultData.statistics.difficulty_score_stats" 
            :key="difficulty"
            class="difficulty-item"
          >
            <div class="difficulty-header">
              <span class="difficulty-label">{{ getDifficultyText(difficulty) }}</span>
              <span class="difficulty-count">{{ stats.count }}题</span>
            </div>
            <div class="difficulty-progress">
              <van-progress 
                :percentage="stats.score_rate" 
                stroke-width="6" 
                :color="getDifficultyColor(difficulty)"
                track-color="#f0f0f0"
              />
              <div class="score-rate">得分率：{{ stats.score_rate }}%</div>
            </div>
            <div class="score-info">
              <span>得分：{{ stats.student_score }}/{{ stats.total_score }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 时间信息卡片 -->
      <div class="time-info-card">
        <div class="card-header">
          <van-icon name="clock-o" color="#3498db" size="20px" />
          <h3 class="card-title">时间信息</h3>
        </div>
        
        <div class="time-details">
          <div class="time-item" v-if="resultData.start_time">
            <van-icon name="play-circle-o" color="#7f8c8d" size="16px" />
            <div class="time-content">
              <div class="time-label">开始时间</div>
              <div class="time-value">{{ formatDateTime(resultData.start_time) }}</div>
            </div>
          </div>
          
          <div class="time-item" v-if="resultData.submit_time">
            <van-icon name="checked" color="#7f8c8d" size="16px" />
            <div class="time-content">
              <div class="time-label">提交时间</div>
              <div class="time-value">{{ formatDateTime(resultData.submit_time) }}</div>
            </div>
          </div>
          
          <div class="time-item" v-if="resultData.total_time_used">
            <van-icon name="stopwatch-o" color="#7f8c8d" size="16px" />
            <div class="time-content">
              <div class="time-label">答题用时</div>
              <div class="time-value">{{ formatDuration(resultData.total_time_used) }}</div>
            </div>
          </div>
          
          <div class="time-item" v-if="resultData.is_auto_submitted">
            <van-icon name="warning-o" color="#f39c12" size="16px" />
            <div class="time-content">
              <div class="time-label">提交方式</div>
              <div class="time-value">系统自动提交</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 题目详情弹窗 -->
    <van-popup
      v-model="showQuestionDetail"
      round
      position="bottom"
      closeable
      close-icon-position="top-left"
      :style="{ height: '90%', padding: '20px' }"
    >
      <div class="question-detail-popup" v-if="currentQuestionDetail">
        <h3 class="popup-title">第{{ currentQuestionDetail.order }}题详情</h3>
        
        <div class="popup-content">
          <!-- 题目基本信息 -->
          <div class="detail-header">
            <div class="detail-scores">
              <span class="detail-score">分值：{{ currentQuestionDetail.score }}</span>
              <span 
                class="detail-student-score" 
                :class="getScoreClass(currentQuestionDetail)"
              >
                得分：{{ currentQuestionDetail.student_score || 0 }}
              </span>
            </div>
            
            <van-tag 
              v-if="currentQuestionDetail.is_correct" 
              type="success" 
              size="small"
            >
              <van-icon name="passed" />
              正确
            </van-tag>
            <van-tag 
              v-else 
              type="danger" 
              size="small"
            >
              <van-icon name="close" />
              错误
            </van-tag>
          </div>
          
          <!-- 难度和类型 -->
          <div class="detail-meta">
            <van-tag 
              size="small" 
              :type="getDifficultyType(currentQuestionDetail.difficulty)"
              v-if="currentQuestionDetail.difficulty"
            >
              {{ currentQuestionDetail.difficulty_display }}
            </van-tag>
            <span class="detail-type">{{ currentQuestionDetail.question_type_display }}</span>
          </div>
          
          <!-- 知识点 -->
          <div class="detail-knowledge" v-if="currentQuestionDetail.knowledge_details && currentQuestionDetail.knowledge_details.length > 0">
            <h4 class="detail-section-title">知识点</h4>
            <div class="knowledge-list">
              <div 
                v-for="(knowledge, index) in currentQuestionDetail.knowledge_details" 
                :key="index"
                class="knowledge-item"
              >
                <van-icon name="label-o" color="#3498db" size="14px" />
                <span class="knowledge-name">{{ knowledge.full_name || knowledge.name }}</span>
              </div>
            </div>
          </div>
          
          <!-- 题目内容 -->
          <div class="detail-content">
            <h4 class="detail-section-title">题目内容</h4>
            <div class="question-text" ref="questionText"></div>
            
            <!-- 题目图片 -->
            <div class="question-image" v-if="currentQuestionDetail.question_image">
              <img 
                :src="currentQuestionDetail.question_image" 
                alt="题目图片"
                @error="handleImageError"
              />
            </div>
            
            <!-- 参数展示 -->
            <div class="detail-parameters" v-if="currentQuestionDetail.generated_parameters">
              <h4 class="detail-section-title">题目参数</h4>
              <div class="parameters-grid">
                <div 
                  v-for="(value, key) in currentQuestionDetail.generated_parameters" 
                  :key="key"
                  class="parameter-item"
                >
                  <span class="param-name">{{ key }} =</span>
                  <span class="param-value">{{ value }}</span>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 学生答案 -->
          <div class="detail-student-answer">
            <h4 class="detail-section-title">学生答案</h4>
            <div class="student-answers">
              <div 
                v-for="(answer, index) in currentQuestionDetail.student_answers" 
                :key="index"
                class="answer-item"
              >
                <div class="answer-label">第{{ index + 1 }}空：</div>
                <div class="answer-value" :class="getAnswerClass(currentQuestionDetail, index)">
                  {{ answer || '未填写' }}
                </div>
              </div>
            </div>
          </div>
          
          <!-- 参考答案 -->
          <div class="detail-correct-answer" v-if="showCorrectAnswer && currentQuestionDetail.correct_answers">
            <h4 class="detail-section-title">参考答案</h4>
            <div class="correct-answers">
              <div 
                v-for="(answer, index) in currentQuestionDetail.correct_answers" 
                :key="index"
                class="answer-item"
              >
                <div class="answer-label">第{{ index + 1 }}空：</div>
                <div class="answer-value correct-answer">
                  {{ answer }}
                </div>
              </div>
            </div>
          </div>
          
          <!-- 备注 -->
          <div class="detail-remark" v-if="currentQuestionDetail.remark">
            <h4 class="detail-section-title">备注</h4>
            <p class="remark-content">{{ currentQuestionDetail.remark }}</p>
          </div>
        </div>
      </div>
    </van-popup>

    <!-- 错误状态 -->
    <div class="error-container" v-if="!loading && !resultData">
      <div class="error-content">
        <van-icon name="warning-o" color="#e74c3c" size="60px" />
        <h2 class="error-title">加载失败</h2>
        <p class="error-message">{{ errorMessage || '无法加载答题详情' }}</p>
        <van-button 
          round 
          type="primary" 
          size="large"
          @click="back"
          class="error-button"
        >
          返回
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
  NoticeBar,
  Toast,
  Popup
} from 'vant';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default {
  name: 'ExamResultDetail',
  components: {
    [NavBar.name]: NavBar,
    [Icon.name]: Icon,
    [Tag.name]: Tag,
    [Button.name]: Button,
    [Loading.name]: Loading,
    [Progress.name]: Progress,
    [NoticeBar.name]: NoticeBar,
    [Popup.name]: Popup
  },
  data() {
    return {
      examRecordId: null,
      examId: null,
      examTitle: '',
      loading: true,
      errorMessage: '',
      
      // 结果数据
      resultData: null,
      
      // 弹窗控制
      showQuestionDetail: false,
      currentQuestionDetail: null,
      showAllKnowledge: false,
      
      // 样式相关
      contentStyle: {
        paddingTop: '60px'
      }
    };
  },
  computed: {
    // 是否显示正确答案
    showCorrectAnswer() {
      return this.resultData && this.resultData.permissions && this.resultData.permissions.can_view_answer;
    }
  },
  mounted() {
    this.examRecordId = this.$route.params.exam_record_id || this.$route.query.exam_record_id;
    this.examId = this.$route.params.exam_id || this.$route.query.exam_id;
    this.examTitle = this.$route.query.title || '答题详情';
    
    if (!this.examRecordId) {
      this.errorMessage = '考试记录ID不能为空';
      this.loading = false;
      return;
    }
    
    this.loadExamResult();
  },
  methods: {
    async loadExamResult() {
      this.loading = true;
      
      try {
        // 调用exam-result接口获取考试结果
        const response = await this.$axios.get(`/student-exam/exam-result/${this.examRecordId}`);
        
        if (response.data.success) {
          this.resultData = response.data.data;
          this.examTitle = this.resultData.exam_title || this.examTitle;
          
          console.log('考试结果数据:', this.resultData);
        } else {
          this.errorMessage = response.data.message || '加载考试结果失败';
          Toast.fail(this.errorMessage);
        }
      } catch (error) {
        console.error('加载考试结果失败:', error);
        this.errorMessage = '网络错误，请稍后重试';
        Toast.fail('网络错误，请检查网络连接');
      } finally {
        this.loading = false;
      }
    },
    
    // 查看题目详情
    viewQuestionDetail(question) {
      this.currentQuestionDetail = question;
      this.showQuestionDetail = true;
      
      // 等待弹窗打开后渲染题目内容
      this.$nextTick(() => {
        // 修复bug：在渲染新内容前先清空DOM
        if (this.$refs.questionText) {
          this.$refs.questionText.innerHTML = '';
        }
        this.renderQuestionText();
      });
    },
    
    // 渲染题目内容
    renderQuestionText() {
      const element = this.$refs.questionText;
      if (!element || !this.currentQuestionDetail) return;
      
      // 修复bug：每次渲染前先清空内容
      element.innerHTML = '';

      let content = this.currentQuestionDetail.content || '';
      
      // 处理参数替换
      if (this.currentQuestionDetail.generated_parameters) {
        content = this.replaceParameters(content, this.currentQuestionDetail.generated_parameters);
      }
      
      // 渲染题目内容，处理LaTeX公式
      content = this.renderQuestionContent(content);
      
      element.innerHTML = content;
    },
    
    // 渲染题目内容，处理LaTeX公式
    renderQuestionContent(content) {
      let result = content || '';
      
      // 处理填空
      result = result.replace(/_{6}/g, 
        '<span class="blank-highlight">__________</span>');
      
      // 处理换行
      result = result.replace(/\n/g, '<br>');
      
      // 处理LaTeX公式
      result = this.renderLatexInContentEnhanced(result);
      
      return result;
    },

    // 增强的LaTeX渲染
    renderLatexInContentEnhanced(content) {
      if (!content || typeof content !== 'string') return content;
      
      try {
        // 保存原始的HTML实体
        const entities = {
          '&lt;': '<',
          '&gt;': '>',
          '&amp;': '&',
          '&quot;': '"',
          '&#39;': "'"
        };
        
        // 临时替换HTML实体
        const tempMarkers = {};
        Object.keys(entities).forEach(entity => {
          const marker = `__HTML_ENTITY_${Object.keys(tempMarkers).length}__`;
          tempMarkers[marker] = entities[entity];
          content = content.replace(new RegExp(entity, 'g'), marker);
        });
        
        // 处理LaTeX公式的模式
        const patterns = [
          {
            // 块级公式 $$...$$
            regex: /\$\$([\s\S]*?)\$\$/g,
            displayMode: true
          },
          {
            // 行内公式 $...$
            regex: /(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g,
            displayMode: false
          },
          {
            // LaTeX环境 \[...\]
            regex: /\\\[([\s\S]*?)\\\]/g,
            displayMode: true
          },
          {
            // LaTeX行内公式 \(...\)
            regex: /\\\(([\s\S]*?)\\\)/g,
            displayMode: false
          },
          {
            // 处理 \begin{equation}...\end{equation}
            regex: /\\begin\{equation\}([\s\S]*?)\\end\{equation\}/g,
            displayMode: true
          },
          {
            // 处理 \begin{align}...\end{align}
            regex: /\\begin\{align\}([\s\S]*?)\\end\{align\}/g,
            displayMode: true
          }
        ];
        
        let result = content;
        
        // 按顺序处理各种LaTeX模式
        patterns.forEach(({ regex, displayMode }) => {
          result = result.replace(regex, (match, formula) => {
            try {
              // 清理公式
              let cleanFormula = formula.trim();
              
              // 恢复临时替换的HTML实体
              Object.keys(tempMarkers).forEach(marker => {
                cleanFormula = cleanFormula.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
              });
              
              // 渲染LaTeX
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
              // 恢复原始公式
              Object.keys(tempMarkers).forEach(marker => {
                match = match.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
              });
              return this.wrapLatexError(match, error);
            }
          });
        });
        
        // 恢复临时替换的HTML实体
        Object.keys(tempMarkers).forEach(marker => {
          result = result.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
        });
        
        return result;
        
      } catch (error) {
        console.error('处理LaTeX时发生全局错误:', error);
        return content;
      }
    },
    
    // LaTeX错误包装
    wrapLatexError(match, error) {
      return `<span class="latex-error" title="LaTeX渲染失败: ${error.message}">${match}</span>`;
    },
    
    // 转义正则表达式特殊字符
    escapeRegExp(string) {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    },
    
    // 替换参数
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
    
    // 获取分数样式类
    getScoreClass(question) {
      if (question.is_correct) {
        return 'score-correct';
      } else if (question.student_score > 0) {
        return 'score-partial';
      } else {
        return 'score-wrong';
      }
    },
    
    // 获取答案样式类
    getAnswerClass(question, index) {
      if (!question.student_answers || !question.student_answers[index]) {
        return 'answer-empty';
      }
      
      if (!question.correct_answers || index >= question.correct_answers.length) {
        return 'answer-unknown';
      }
      
      if (question.student_answers[index] === question.correct_answers[index]) {
        return 'answer-correct';
      } else {
        return 'answer-wrong';
      }
    },
    
    // 获取难度标签类型
    getDifficultyType(difficulty) {
      const typeMap = {
        1: 'success', // 简单
        2: 'primary', // 较易
        3: '',        // 中等
        4: 'warning', // 较难
        5: 'danger'   // 困难
      };
      return typeMap[difficulty] || '';
    },
    
    // 获取难度文本
    getDifficultyText(difficulty) {
      const textMap = {
        1: '简单',
        2: '较易',
        3: '中等',
        4: '较难',
        5: '困难'
      };
      return textMap[difficulty] || '未知';
    },
    
    // 获取难度颜色
    getDifficultyColor(difficulty) {
      const colorMap = {
        1: '#2ecc71', // 简单 - 绿色
        2: '#3498db', // 较易 - 蓝色
        3: '#f39c12', // 中等 - 橙色
        4: '#e67e22', // 较难 - 深橙色
        5: '#e74c3c'  // 困难 - 红色
      };
      return colorMap[difficulty] || '#3498db';
    },
    
    // 获取掌握率颜色
    getMasteryColor(rate) {
      if (rate >= 90) return '#2ecc71';
      if (rate >= 80) return '#3498db';
      if (rate >= 70) return '#f39c12';
      if (rate >= 60) return '#e67e22';
      return '#e74c3c';
    },
    
    // 格式化日期时间
    formatDateTime(timestamp) {
      if (!timestamp) return '--';
      
      try {
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) {
          return timestamp.substring(0, 16);
        }
        
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        
        return `${year}-${month}-${day} ${hours}:${minutes}`;
      } catch (error) {
        console.error('日期格式化错误:', error);
        return timestamp;
      }
    },
    
    // 格式化时长
    formatDuration(seconds) {
      if (!seconds) return '0秒';
      
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      
      if (hours > 0) {
        return `${hours}小时${minutes}分${secs}秒`;
      } else if (minutes > 0) {
        return `${minutes}分${secs}秒`;
      } else {
        return `${secs}秒`;
      }
    },
    
    // 图片加载错误处理
    handleImageError(event) {
      event.target.style.display = 'none';
      const parent = event.target.parentElement;
      if (parent) {
        parent.innerHTML = '<div class="image-error">图片加载失败</div>';
      }
    },
    
    // 返回
    back() {
      this.$router.go(-1);
    }
  }
};
</script>

<style scoped>
.exam-detail-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4edf9 100%);
  min-height: 100vh;
  position: relative;
}

/* 固定头部 */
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

/* 分数显示 */
.exam-score {
  display: flex;
  align-items: baseline;
  color: white;
  font-weight: bold;
}

.score-value {
  font-size: 20px;
  margin-right: 2px;
}

.score-label {
  font-size: 14px;
  opacity: 0.9;
}

/* 加载状态 */
.loading-overlay {
  position: fixed;
  top: 60px;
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
  padding-bottom: 20px;
  max-width: 100%;
  overflow-x: hidden;
}

/* 学生信息卡片 */
.student-info-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.student-header {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.student-name {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 0 12px;
}

.student-details {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.detail-item {
  display: flex;
  align-items: center;
  font-size: 14px;
  color: #5d6d7e;
}

.detail-item .van-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

/* 考试概览卡片 */
.overview-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.overview-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.overview-title {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 0 12px;
}

.overview-content {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.overview-item {
  text-align: center;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
  transition: all 0.3s ease;
}

.overview-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.overview-value {
  font-size: 24px;
  font-weight: bold;
  color: #1a5fb4;
  line-height: 1.2;
  margin-bottom: 4px;
}

.overview-label {
  font-size: 13px;
  color: #7f8c8d;
}

.overview-footer {
  display: flex;
  justify-content: space-between;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}

.score-rate,
.correct-rate {
  display: flex;
  align-items: center;
  font-size: 14px;
  color: #5d6d7e;
}

.rate-value {
  font-weight: bold;
  color: #2ecc71;
  margin-left: 4px;
}

/* 题目列表 */
.question-list {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.list-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.list-title {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 0 12px;
}

.question-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.question-item {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.question-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.question-item.question-correct {
  border-color: rgba(46, 204, 113, 0.3);
}

.question-item.question-incorrect {
  border-color: rgba(231, 76, 60, 0.3);
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.item-order {
  font-size: 16px;
  font-weight: 600;
  color: #1a5fb4;
}

.item-scores {
  display: flex;
  align-items: center;
  gap: 12px;
}

.item-score {
  font-size: 14px;
  color: #3498db;
  font-weight: 500;
}

.item-student-score {
  font-size: 14px;
  font-weight: bold;
  padding: 4px 8px;
  border-radius: 6px;
}

.score-correct {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.score-partial {
  background: rgba(243, 156, 18, 0.1);
  color: #f39c12;
}

.score-wrong {
  background: rgba(231, 76, 60, 0.1);
  color: #e74c3c;
}

.item-content {
  margin-bottom: 12px;
}

.item-title {
  font-size: 15px;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 8px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.item-type {
  font-size: 12px;
  color: #7f8c8d;
}

.knowledge-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}

.more-tag-before {
  color: #1a5fb4;
}

.more-tag {
  font-size: 12px;
  color: #7f8c8d;
  margin-left: 4px;
}

.item-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid rgba(0, 0, 0, 0.05);
}

.item-arrow {
  color: #7f8c8d;
  font-size: 16px;
}

/* 知识点掌握情况卡片 - 修复进度条文字重叠 */
.knowledge-mastery-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.card-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 0 12px;
}

.mastery-items {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mastery-item {
  padding: 12px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
}

.mastery-info {
  margin-bottom: 12px;
}

.knowledge-name {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 4px;
  line-height: 1.4;
}

.knowledge-stats {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #7f8c8d;
  margin-bottom: 8px;
}

.question-count {
  font-weight: 500;
}

.score-rate-text {
  font-weight: 500;
  color: #3498db;
}

.mastery-progress {
  position: relative;
  margin-bottom: 6px; /* 增加底部间距 */
}

.mastery-level {
  font-size: 12px;
  font-weight: 500;
  color: #5d6d7e;
  text-align: right;
  margin-top: 4px; /* 从进度条上方移到下方 */
}

.view-more {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  color: #3498db;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border-top: 1px solid #f0f0f0;
  margin-top: 12px;
}

.view-more .van-icon {
  margin-left: 4px;
}

.more-knowledge {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 难度分析卡片 - 修复进度条文字重叠 */
.difficulty-analysis-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.difficulty-stats {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.difficulty-item {
  padding: 12px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
}

.difficulty-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.difficulty-label {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

.difficulty-count {
  font-size: 12px;
  color: #7f8c8d;
  background: white;
  padding: 2px 6px;
  border-radius: 10px;
  border: 1px solid #e0e0e0;
}

.difficulty-progress {
  margin-bottom: 8px;
  position: relative;
}

.difficulty-rate {
  font-size: 12px;
  font-weight: 500;
  color: #5d6d7e;
  text-align: right;
  margin-top: 4px; /* 从进度条上方移到下方 */
}

.score-info {
  font-size: 12px;
  color: #7f8c8d;
  text-align: right;
}

/* 时间信息卡片 */
.time-info-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

.time-details {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.time-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
}

.time-item .van-icon {
  margin-right: 12px;
  flex-shrink: 0;
}

.time-content {
  flex: 1;
}

.time-label {
  font-size: 12px;
  color: #7f8c8d;
  margin-bottom: 2px;
}

.time-value {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

/* 题目详情弹窗 - 修复宽度和适配手机端 */
.question-detail-popup {
  width: 95%; /* 限制宽度为95% */
  max-width: 100%; /* 确保不超过屏幕宽度 */
  /* margin: 0 auto; 居中显示 */
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden; /* 防止内容溢出 */
}

.popup-title {
  font-size: 20px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 20px 0;
  text-align: center;
  padding: 0 10px; /* 添加内边距防止文字贴边 */
}

.popup-content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden; /* 防止水平滚动 */
  padding-bottom: 20px;
  width: 100%; /* 确保宽度为100% */
  box-sizing: border-box; /* 包含内边距和边框 */
}

/* 题目详情样式 */
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
  flex-wrap: wrap; /* 允许换行 */
  gap: 8px; /* 添加间距 */
}

.detail-scores {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap; /* 允许换行 */
}

.detail-score {
  font-size: 15px;
  color: #3498db;
  font-weight: 500;
}

.detail-student-score {
  font-size: 15px;
  font-weight: bold;
  padding: 6px 10px;
  border-radius: 8px;
  min-width: 80px; /* 确保最小宽度 */
  text-align: center;
}

.detail-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap; /* 允许换行 */
}

.detail-type {
  font-size: 13px;
  color: #7f8c8d;
}

.detail-knowledge {
  margin-bottom: 20px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
  width: 100%; /* 确保宽度 */
  box-sizing: border-box; /* 包含内边距和边框 */
}

.detail-section-title {
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 12px 0;
  display: flex;
  align-items: center;
  width: 100%; /* 确保宽度 */
}

.detail-section-title::before {
  content: '';
  display: block;
  width: 4px;
  height: 16px;
  background: #3498db;
  border-radius: 2px;
  margin-right: 8px;
  flex-shrink: 0; /* 防止收缩 */
}

.knowledge-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%; /* 确保宽度 */
}

.knowledge-item {
  display: flex;
  align-items: flex-start; /* 改为顶部对齐，防止换行问题 */
  font-size: 14px;
  color: #5d6d7e;
  width: 100%; /* 确保宽度 */
  word-break: break-word; /* 允许长单词换行 */
}

.knowledge-item .van-icon {
  margin-right: 8px;
  flex-shrink: 0;
  margin-top: 2px; /* 轻微调整图标位置 */
}

.knowledge-name {
  line-height: 1.4;
  flex: 1; /* 占据剩余空间 */
  word-break: break-word; /* 允许长单词换行 */
}

.detail-content {
  margin-bottom: 20px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
  width: 100%; /* 确保宽度 */
  box-sizing: border-box; /* 包含内边距和边框 */
}

.question-text {
  font-size: 16px;
  line-height: 1.6;
  color: #2c3e50;
  margin-bottom: 16px;
  padding: 12px;
  background: white;
  border-radius: 8px;
  border: 1px solid #eaeaea;
  width: 100%; /* 确保宽度 */
  overflow-wrap: break-word; /* 允许长单词换行 */
  word-break: break-word; /* 允许长单词换行 */
  box-sizing: border-box; /* 包含内边距和边框 */
}

.question-image {
  text-align: center;
  margin: 16px 0;
  width: 100%; /* 确保宽度 */
  overflow: hidden; /* 防止图片溢出 */
}

.question-image img {
  max-width: 100%; /* 限制图片最大宽度 */
  max-height: 200px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: block; /* 防止图片底部空隙 */
  margin: 0 auto; /* 居中 */
}

.image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100px;
  color: #909399;
  font-size: 14px;
  border: 1px dashed #e0e0e0;
  border-radius: 8px;
  width: 100%; /* 确保宽度 */
}

.detail-parameters {
  margin-top: 16px;
  padding: 12px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  width: 100%; /* 确保宽度 */
  box-sizing: border-box; /* 包含内边距和边框 */
}

.parameters-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%; /* 确保宽度 */
}

.parameter-item {
  display: flex;
  align-items: center;
  background: #f0f7ff;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
  min-width: 0; /* 允许收缩 */
  flex: 1 1 auto; /* 允许伸缩 */
  box-sizing: border-box; /* 包含内边距和边框 */
}

.param-name {
  color: #5d6d7e;
  margin-right: 4px;
  font-weight: 600;
  font-size: 13px;
  white-space: nowrap; /* 防止参数名换行 */
}

.param-value {
  color: #1a5fb4;
  font-weight: bold;
  font-size: 14px;
  white-space: nowrap; /* 防止参数值换行 */
}

.detail-student-answer,
.detail-correct-answer {
  margin-bottom: 20px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
  width: 100%; /* 确保宽度 */
  box-sizing: border-box; /* 包含内边距和边框 */
}

.student-answers,
.correct-answers {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%; /* 确保宽度 */
}

.answer-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  width: 100%; /* 确保宽度 */
  box-sizing: border-box; /* 包含内边距和边框 */
  flex-wrap: wrap; /* 允许换行 */
  min-height: 48px; /* 确保最小高度 */
}

.answer-label {
  font-weight: 600;
  color: #5d6d7e;
  min-width: 60px;
  margin-right: 12px;
  flex-shrink: 0; /* 防止标签收缩 */
}

.answer-value {
  flex: 1; /* 占据剩余空间 */
  font-weight: 500;
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
  min-height: 40px;
  display: flex;
  align-items: center;
  word-break: break-word; /* 允许长答案换行 */
  min-width: 0; /* 允许收缩 */
}

.answer-correct {
  background: rgba(46, 204, 113, 0.1);
  border-color: #2ecc71;
  color: #2ecc71;
  font-weight: bold;
}

.answer-wrong {
  background: rgba(231, 76, 60, 0.1);
  border-color: #e74c3c;
  color: #e74c3c;
  font-weight: bold;
}

.answer-empty {
  background: rgba(149, 165, 166, 0.1);
  border-color: #95a5a6;
  color: #7f8c8d;
  font-style: italic;
}

.answer-unknown {
  background: rgba(243, 156, 18, 0.1);
  border-color: #f39c12;
  color: #f39c12;
}

.correct-answer {
  background: rgba(46, 204, 113, 0.1);
  border-color: #2ecc71;
  color: #2ecc71;
  font-weight: bold;
}

.detail-remark {
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
  width: 100%; /* 确保宽度 */
  box-sizing: border-box; /* 包含内边距和边框 */
}

.remark-content {
  font-size: 14px;
  color: #5d6d7e;
  line-height: 1.6;
  margin: 0;
  padding: 12px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  word-break: break-word; /* 允许长文本换行 */
  width: 100%; /* 确保宽度 */
  box-sizing: border-box; /* 包含内边距和边框 */
}

/* 错误状态 */
.error-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  padding: 20px;
  padding-top: 100px;
}

.error-content {
  text-align: center;
  background: white;
  border-radius: 20px;
  padding: 40px 30px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  max-width: 400px;
  width: 100%;
}

.error-title {
  font-size: 24px;
  font-weight: bold;
  color: #2c3e50;
  margin: 20px 0 10px 0;
}

.error-message {
  font-size: 16px;
  color: #7f8c8d;
  margin: 0 0 30px 0;
  line-height: 1.5;
}

.error-button {
  width: 100%;
  height: 50px;
  font-size: 16px;
  font-weight: 600;
  background: linear-gradient(135deg, #3498db, #2ecc71);
  border: none;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
}

/* 响应式布局 */
@media (max-width: 480px) {
  .exam-content {
    padding: 12px;
    padding-bottom: 20px;
  }
  
  .student-info-card,
  .overview-card,
  .question-list,
  .knowledge-mastery-card,
  .difficulty-analysis-card,
  .time-info-card {
    padding: 16px;
  }
  
  .overview-content {
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  
  .overview-value {
    font-size: 22px;
  }
  
  .knowledge-name {
    font-size: 13px;
  }
  
  .detail-section-title {
    font-size: 15px;
  }
  
  .question-text {
    font-size: 15px;
    padding: 10px;
  }
  
  /* 弹窗在小屏幕上的适配 */
  .question-detail-popup {
    width: 92%; /* 在小屏幕上进一步缩小宽度 */
  }
  
  .popup-title {
    font-size: 18px;
    padding: 0 5px;
  }
  
  .detail-scores {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .detail-meta {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  
  .parameters-grid {
    grid-template-columns: 1fr; /* 在小屏幕上参数垂直排列 */
  }
  
  .parameter-item {
    min-width: 100%; /* 在小屏幕上参数项占满宽度 */
  }
  
  .answer-item {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .answer-label {
    margin-right: 0;
    margin-bottom: 6px;
    min-width: auto;
  }
  
  .answer-value {
    width: 90%;
  }
}

@media (max-width: 360px) {
  .exam-content {
    padding: 10px;
  }
  
  .student-info-card,
  .overview-card,
  .question-list,
  .knowledge-mastery-card,
  .difficulty-analysis-card,
  .time-info-card {
    padding: 12px;
  }
  
  .overview-value {
    font-size: 20px;
  }
  
  .student-name,
  .overview-title,
  .list-title,
  .card-title {
    font-size: 16px;
  }
  
  .item-order {
    font-size: 15px;
  }
  
  .item-title {
    font-size: 14px;
  }
  
  /* 弹窗在更小屏幕上的适配 */
  .question-detail-popup {
    width: 90%; /* 在更小屏幕上进一步缩小宽度 */
  }
  
  .popup-title {
    font-size: 16px;
  }
  
  .detail-score,
  .detail-student-score {
    font-size: 14px;
  }
  
  .detail-type {
    font-size: 12px;
  }
  
  .knowledge-item {
    font-size: 13px;
  }
  
  .answer-value {
    font-size: 13px;
    padding: 4px 8px;
  }
}

/* 动画效果 */
.question-item,
.overview-item,
.mastery-item,
.difficulty-item,
.time-item {
  transition: all 0.3s ease;
}

.question-item:hover,
.overview-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 滚动条美化 */
.popup-content::-webkit-scrollbar {
  width: 4px;
}

.popup-content::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.popup-content::-webkit-scrollbar-thumb {
  background: #1a5fb4;
  border-radius: 2px;
}

.popup-content::-webkit-scrollbar-thumb:hover {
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

/* 空白高亮 */
.blank-highlight {
  display: inline-block;
  min-width: 40px; /* 在小屏幕上减小最小宽度 */
  height: 20px; /* 在小屏幕上减小高度 */
  line-height: 20px;
  text-align: center;
  background: #3498db;
  color: white;
  border-radius: 4px;
  margin: 0 3px; /* 在小屏幕上减小边距 */
  padding: 0 6px; /* 在小屏幕上减小内边距 */
  font-weight: bold;
  vertical-align: middle;
  font-size: 0.9em; /* 在小屏幕上减小字体 */
}

/* 参数高亮 */
.param-highlight {
  display: inline-block;
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  color: white;
  padding: 2px 6px; /* 在小屏幕上减小内边距 */
  border-radius: 4px;
  margin: 0 2px;
  font-weight: bold;
  font-size: 0.9em; /* 在小屏幕上减小字体 */
  box-shadow: 0 1px 3px rgba(243, 156, 18, 0.3);
  vertical-align: middle;
}

/* 在小屏幕上进一步调整LaTeX相关样式 */
@media (max-width: 480px) {
  .blank-highlight {
    min-width: 30px;
    height: 18px;
    line-height: 18px;
    padding: 0 4px;
    font-size: 0.8em;
  }
  
  .param-highlight {
    padding: 1px 4px;
    font-size: 0.8em;
  }
  
  .katex {
    font-size: 1em !important; /* 在小屏幕上减小KaTeX字体 */
  }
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