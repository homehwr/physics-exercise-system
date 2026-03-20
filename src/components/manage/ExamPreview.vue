<template>
  <div class="exam-preview-container">
    <!-- 试卷头部信息 -->
    <div class="exam-header">
      <div class="header-content">
        <h1 class="exam-title">{{ examData.title }}</h1>
        <div class="exam-subtitle">
          <span v-if="examData.description">{{ examData.description }}</span>
        </div>
        
        <div class="exam-meta-info">
          <div class="meta-grid">
            <div class="meta-item">
              <i class="el-icon-user meta-icon"></i>
              <span class="meta-label">创建者：</span>
              <span class="meta-value">{{ examData.creator_name }}</span>
            </div>
            
            <div class="meta-item">
              <i class="el-icon-time meta-icon"></i>
              <span class="meta-label">考试时长：</span>
              <span class="meta-value">{{ examData.time_limit }} 分钟</span>
            </div>
            
            <div class="meta-item">
              <i class="el-icon-edit-outline meta-icon"></i>
              <span class="meta-label">题目数量：</span>
              <span class="meta-value">{{ examData.question_count }} 题</span>
            </div>
            
            <div class="meta-item">
              <i class="el-icon-star-off meta-icon"></i>
              <span class="meta-label">试卷总分：</span>
              <span class="meta-value">{{ examData.total_score }} 分</span>
            </div>
            
            <div class="meta-item" v-if="examData.start_time">
              <i class="el-icon-alarm-clock meta-icon"></i>
              <span class="meta-label">开始时间：</span>
              <span class="meta-value">{{ formatDateTime(examData.start_time) }}</span>
            </div>
            
            <div class="meta-item" v-if="examData.end_time">
              <i class="el-icon-timer meta-icon"></i>
              <span class="meta-label">结束时间：</span>
              <span class="meta-value">{{ formatDateTime(examData.end_time) }}</span>
            </div>
            
            <div class="meta-item">
              <i class="el-icon-collection-tag meta-icon"></i>
              <span class="meta-label">试卷状态：</span>
              <el-tag :type="getStatusType(examData.status)" size="small">
                {{ examData.status_display }}
              </el-tag>
            </div>
          </div>
        </div>
        
        <!-- 试卷设置 -->
        <div class="exam-settings" v-if="examSettings.length > 0">
          <el-tag
            v-for="setting in examSettings"
            :key="setting"
            type="info"
            size="small"
            class="setting-tag"
          >
            {{ setting }}
          </el-tag>
        </div>
      </div>
      
      <!-- 操作按钮 -->
      <div class="header-actions">
        <el-button 
          @click="handlePrint" 
          type="primary" 
          icon="el-icon-printer"
          v-print="printConfig"
        >
          打印试卷
        </el-button>
        
        <el-button 
          @click="refreshAllRandomQuestions" 
          type="warning" 
          icon="el-icon-refresh"
          v-if="hasRandomQuestions"
          :loading="refreshingAll"
        >
          刷新所有随机参数
        </el-button>
        
        <el-button 
          @click="handleBack" 
          icon="el-icon-back"
        >
          返回
        </el-button>
      </div>
    </div>

    <!-- 题目列表 -->
    <div class="questions-container" id="print-content">
      <div 
        v-for="(question, index) in examData.questions" 
        :key="question.id + '_' + question.parameterVersion"
        class="question-item"
      >
        <div class="question-header">
          <div class="question-number">
            <span class="number-circle">第 {{ index + 1 }} 题</span>
            <span class="question-score">{{ question.score }} 分</span>
            <el-tag 
              size="small" 
              :type="question.question_type === 1 ? 'primary' : 'warning'"
            >
              {{ question.question_type_display }}
            </el-tag>
          </div>
          
          <div class="question-meta">
            <el-tag 
              v-if="question.difficulty" 
              size="mini" 
              :type="getDifficultyType(question.difficulty)"
            >
              {{ question.difficulty_display }}
            </el-tag>
            
            <span 
              v-if="question.knowledge_points && question.knowledge_points.length > 0" 
              class="knowledge-tags"
            >
              <el-tag
                v-for="(point, idx) in question.knowledge_points"
                :key="idx"
                size="mini"
                type="info"
              >
                {{ point }}
              </el-tag>
            </span>
          </div>
        </div>

        <div class="question-content">
          <!-- 题目图片 -->
          <div v-if="question.question_image" class="question-image">
            <el-image
              :src="question.question_image"
              :preview-src-list="[question.question_image]"
              fit="contain"
              style="max-width: 400px; max-height: 300px;"
            >
              <div slot="error" class="image-error">
                <i class="el-icon-picture-outline"></i>
                <span>图片加载失败</span>
              </div>
            </el-image>
          </div>
          
          <!-- 题目内容 -->
          <div class="content-container">
            <div class="content-text" ref="latexContent">
              <div v-html="renderQuestionContent(question)"></div>
            </div>
            
            <!-- 随机题目操作 -->
            <div v-if="question.question_type === 2" class="random-question-actions">
              <el-button 
                @click="refreshQuestionParameters(question)"
                type="primary" 
                size="small" 
                icon="el-icon-refresh"
                :loading="question.refreshing"
              >
                刷新参数
              </el-button>
              
              <span v-if="question.generated_parameters" class="parameters-status">
                当前参数已刷新 {{ question.refreshCount || 1 }} 次
              </span>
            </div>
          </div>
          
          <!-- 参数显示 -->
          <div v-if="question.generated_parameters && Object.keys(question.generated_parameters).length > 0" class="parameters-section">
            <h4>题目参数：</h4>
            <div class="parameters-grid">
              <div 
                v-for="(value, key) in question.generated_parameters" 
                :key="key"
                class="parameter-item"
              >
                <span class="param-name">{{ key }} =</span>
                <span class="param-value">{{ value }}</span>
                <span v-if="getParameterRule(question, key)" class="param-range">
                  ({{ getParameterRule(question, key).min }}~{{ getParameterRule(question, key).max }})
                </span>
              </div>
            </div>
          </div>
          
          <!-- 答案显示（如果有权限） -->
          <div v-if="showAnswers" class="answer-section">
            <h4>参考答案：</h4>
            <div v-if="question.question_type === 1 && question.correct_answer" class="regular-answers">
              <div 
                v-for="(answer, answerIndex) in question.correct_answer" 
                :key="answerIndex"
                class="answer-item"
              >
                <span class="answer-number">第 {{ answerIndex + 1 }} 空：</span>
                <span class="answer-content">{{ answer }}</span>
              </div>
            </div>
            
            <div v-else-if="question.question_type === 2" class="random-answers">
              <div v-if="question.answer_formula" class="formula-section">
                <div class="formula-title">答案公式：</div>
                <div 
                  v-for="(formula, formulaIndex) in question.answer_formula" 
                  :key="formulaIndex"
                  class="formula-item"
                >
                  <span class="formula-number">第 {{ formulaIndex + 1 }} 空：</span>
                  <span class="formula-content latex-formula" v-html="formula"></span>
                </div>
              </div>
              
              <div v-if="question.actual_answers && question.actual_answers.length > 0" class="actual-answers">
                <div class="actual-title">计算答案：</div>
                <div 
                  v-for="(answer, actualIndex) in question.actual_answers" 
                  :key="actualIndex"
                  class="actual-item"
                >
                  <span class="actual-number">第 {{ actualIndex + 1 }} 空：</span>
                  <span class="actual-content">{{ answer }}</span>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 备注 -->
          <div v-if="question.remark" class="remark-section">
            <h4>题目备注：</h4>
            <p>{{ question.remark }}</p>
          </div>
        </div>
        
        <!-- 分割线 -->
        <div class="question-divider"></div>
      </div>
      
      <!-- 试卷统计 -->
      <div class="exam-statistics">
        <h3>试卷统计</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-label">题目总数</div>
            <div class="stat-value">{{ examData.question_count }}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">试卷总分</div>
            <div class="stat-value">{{ examData.total_score }}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">随机参数题</div>
            <div class="stat-value">{{ randomQuestionCount }}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">常规填空题</div>
            <div class="stat-value">{{ regularQuestionCount }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 页面底部 -->
    <div class="page-footer">
      <div class="footer-content">
        <div class="footer-text">
          <p>试卷编号：{{ examData.exam_id }}</p>
          <p>创建时间：{{ formatDateTime(examData.created_at) }}</p>
          <p v-if="examData.published_at">发布时间：{{ formatDateTime(examData.published_at) }}</p>
        </div>
        
        <div class="footer-actions">
          <el-switch
            v-model="showAnswers"
            active-text="显示答案"
            inactive-text="隐藏答案"
            v-if="examData.is_answer_visible"
          />
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-overlay">
      <el-card class="loading-card">
        <div class="loading-content">
          <i class="el-icon-loading loading-icon"></i>
          <p>正在加载试卷数据...</p>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script>
import { getExamPreview } from '@/api/exam'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export default {
  name: 'ExamPreview',
  props: {
    examId: {
      type: [String, Number],
      required: true
    }
  },
  data() {
    return {
      loading: false,
      refreshingAll: false,
      examData: {
        title: '',
        description: '',
        creator_name: '',
        time_limit: 0,
        total_score: 0,
        question_count: 0,
        status: 0,
        status_display: '',
        questions: []
      },
      showAnswers: true,
      
      // 打印配置
      printConfig: {
        id: 'print-content',
        popTitle: '试卷预览',
        extraHead: '<meta http-equiv="Content-Language" content="zh-cn"/>',
        extraCss: `
          @media print {
            body { font-size: 12pt; }
            .question-item { page-break-inside: avoid; }
            .header-actions, .footer-actions, .random-question-actions { display: none; }
            .answer-section { display: none !important; }
          }
        `
      }
    }
  },
  computed: {
    // 试卷设置标签
    examSettings() {
      const settings = []
      if (this.examData.is_random_order) {
        settings.push('题目随机排序')
      }
      if (this.examData.is_answer_visible) {
        settings.push('允许查看答案')
      }
      if (this.examData.is_score_visible) {
        settings.push('显示分数')
      }
      if (this.examData.allow_multiple_attempts) {
        settings.push('允许多次答题')
      }
      return settings
    },
    
    // 随机题目数量
    randomQuestionCount() {
      return this.examData.questions.filter(q => q.question_type === 2).length
    },
    
    // 常规题目数量
    regularQuestionCount() {
      return this.examData.questions.filter(q => q.question_type === 1).length
    },
    
    // 是否有随机题目
    hasRandomQuestions() {
      return this.randomQuestionCount > 0
    }
  },
  created() {
    this.loadExamPreview()
  },
  methods: {
    // 加载试卷预览数据
    async loadExamPreview() {
      this.loading = true
      try {
        const response = await getExamPreview(this.examId)
        console.log('试卷预览数据:', response)
        
        if (response.success) {
          this.examData = response.data
          
          // 初始化刷新计数
          this.examData.questions.forEach(q => {
            if (q.question_type === 2) {
              this.$set(q, 'refreshCount', 1)
              this.$set(q, 'refreshing', false)
              this.$set(q, 'parameterVersion', 1) // 用于强制重新渲染
            }
          })
          
          // 设置是否显示答案
          this.showAnswers = this.examData.is_answer_visible
          
          // 渲染 LaTeX
          this.$nextTick(() => {
            this.renderAllLatex()
          })
        } else {
          this.$message.error(response.message || '加载试卷失败')
          this.handleBack()
        }
      } catch (error) {
        console.error('加载试卷预览失败:', error)
        this.$message.error('加载试卷预览失败')
        this.handleBack()
      } finally {
        this.loading = false
      }
    },
    
    // 刷新单个题目的参数
    async refreshQuestionParameters(question) {
      if (question.question_type !== 2) return
      
      question.refreshing = true
      try {
        // 调用 API 重新生成参数
        const response = await getExamPreview(this.examId, true)
        if (response.success) {
          // 找到对应的题目
          const refreshedQuestion = response.data.questions.find(q => q.id === question.id)
          if (refreshedQuestion) {
            // 更新参数
            question.generated_parameters = refreshedQuestion.generated_parameters
            question.actual_answers = refreshedQuestion.actual_answers
            question.refreshCount = (question.refreshCount || 1) + 1
            question.parameterVersion = (question.parameterVersion || 1) + 1
            
            this.$message.success('参数已刷新，题目已更新')
            
            // 重新渲染 LaTeX
            this.$nextTick(() => {
              this.renderLatexInElement(this.$refs.latexContent?.[question.id])
            })
          }
        }
      } catch (error) {
        console.error('刷新参数失败:', error)
        this.$message.error('刷新参数失败')
      } finally {
        question.refreshing = false
      }
    },
    
    // 刷新所有随机题目参数
    async refreshAllRandomQuestions() {
      this.refreshingAll = true
      try {
        const response = await getExamPreview(this.examId, true)
        if (response.success) {
          // 更新所有随机题目
          this.examData.questions.forEach(q => {
            if (q.question_type === 2) {
              const refreshedQuestion = response.data.questions.find(rq => rq.id === q.id)
              if (refreshedQuestion) {
                q.generated_parameters = refreshedQuestion.generated_parameters
                q.actual_answers = refreshedQuestion.actual_answers
                q.refreshCount = (q.refreshCount || 1) + 1
                q.parameterVersion = (q.parameterVersion || 1) + 1
              }
            }
          })
          
          this.$message.success('所有随机题目参数已刷新')
          
          // 重新渲染所有 LaTeX
          this.$nextTick(() => {
            this.renderAllLatex()
          })
        }
      } catch (error) {
        console.error('刷新所有参数失败:', error)
        this.$message.error('刷新所有参数失败')
      } finally {
        this.refreshingAll = false
      }
    },
    // 辅助函数：转义正则表达式特殊字符
    escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    },
    replaceParameters(content, parameters) {
        let result = content
        
        Object.keys(parameters).forEach(key => {
            const placeholder = `{{${key}}}`
            const value = parameters[key]
            const regex = new RegExp(this.escapeRegExp(placeholder), 'g')
            result = result.replace(regex, 
            `<span class="param-highlight" data-param="${key}">${value}</span>`)
        })
        
        return result
    },
    
    // 渲染题目内容，处理 LaTeX 公式
    renderQuestionContent(question) {
        let content = question.content || ''
        
        console.log('题目原始内容:', content)
        
        // 第一步：处理参数替换
        if (question.generated_parameters) {
            content = this.replaceParameters(content, question.generated_parameters)
        }
        
        // 第二步：处理填空
        content = content.replace(/_{6}/g, 
            '<span class="blank-highlight">__________</span>')
        
        // 第三步：处理换行
        content = content.replace(/\n/g, '<br>')
        
        // 第四步：处理 LaTeX 公式
        content = this.renderLatexInContentEnhanced(content)
        
        return content
    },

    // 增强的 LaTeX 渲染，支持更多语法
    renderLatexInContentEnhanced(content) {
        if (!content || typeof content !== 'string') return content
        
        try {
            // 保存原始的 HTML 实体
            const entities = {
            '&lt;': '<',
            '&gt;': '>',
            '&amp;': '&',
            '&quot;': '"',
            '&#39;': "'"
            }
            
            // 临时替换 HTML 实体，避免影响 LaTeX 解析
            const tempMarkers = {}
            Object.keys(entities).forEach(entity => {
            const marker = `__HTML_ENTITY_${Object.keys(tempMarkers).length}__`
            tempMarkers[marker] = entities[entity]
            content = content.replace(new RegExp(entity, 'g'), marker)
            })
            
            // 处理 LaTeX 公式的模式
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
                // LaTeX 环境 \[...\]
                regex: /\\\[([\s\S]*?)\\\]/g,
                displayMode: true
            },
            {
                // LaTeX 行内公式 \(...\)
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
            ]
            
            let result = content
            
            // 按顺序处理各种 LaTeX 模式
            patterns.forEach(({ regex, displayMode }) => {
            result = result.replace(regex, (match, formula) => {
                try {
                // 清理公式
                let cleanFormula = formula.trim()
                
                // 恢复临时替换的 HTML 实体
                Object.keys(tempMarkers).forEach(marker => {
                    cleanFormula = cleanFormula.replace(new RegExp(marker, 'g'), tempMarkers[marker])
                })
                
                // 渲染 LaTeX
                return katex.renderToString(cleanFormula, {
                    throwOnError: false,
                    displayMode: displayMode,
                    // 添加更多配置选项
                    fleqn: false,
                    leqno: false,
                    macros: {
                    "\\RR": "\\mathbb{R}",
                    "\\CC": "\\mathbb{C}",
                    "\\ZZ": "\\mathbb{Z}",
                    "\\QQ": "\\mathbb{Q}",
                    "\\NN": "\\mathbb{N}"
                    }
                })
                } catch (error) {
                console.warn('LaTeX 渲染失败:', formula.substring(0, 50) + '...', error)
                // 恢复原始公式
                Object.keys(tempMarkers).forEach(marker => {
                    match = match.replace(new RegExp(marker, 'g'), tempMarkers[marker])
                })
                return this.wrapLatexError(match, error)
                }
            })
            })
            
            // 恢复临时替换的 HTML 实体
            Object.keys(tempMarkers).forEach(marker => {
            result = result.replace(new RegExp(marker, 'g'), tempMarkers[marker])
            })
            
            return result
            
        } catch (error) {
            console.error('处理 LaTeX 时发生全局错误:', error)
            return content
        }
    },
    
    // 在元素中渲染 LaTeX
    renderLatexInElement(element) {
      if (!element) return
      
      // 查找所有 LaTeX 元素
      const latexElements = element.querySelectorAll('.latex-formula, [data-latex]')
      latexElements.forEach(el => {
        const latex = el.getAttribute('data-latex') || el.textContent
        try {
          katex.render(latex, el, {
            throwOnError: false,
            displayMode: el.classList.contains('latex-display')
          })
        } catch (error) {
          console.error('LaTeX 渲染失败:', error)
        }
      })
    },
    
    // 渲染所有 LaTeX
    renderAllLatex() {
      if (!this.$refs.latexContent) return
      
      this.$refs.latexContent.forEach(element => {
        this.renderLatexInElement(element)
      })
    },
    
    // 获取参数规则
    getParameterRule(question, paramName) {
      if (!question.parameter_rules || !Array.isArray(question.parameter_rules)) {
        return null
      }
      return question.parameter_rules.find(rule => rule.name === paramName)
    },
    
    // 格式化日期时间
    formatDateTime(dateTime) {
      if (!dateTime) return ''
      
      try {
        const date = new Date(dateTime)
        if (isNaN(date.getTime())) {
          return dateTime.substring(0, 16)
        }
        
        const year = date.getFullYear()
        const month = (date.getMonth() + 1).toString().padStart(2, '0')
        const day = date.getDate().toString().padStart(2, '0')
        const hours = date.getHours().toString().padStart(2, '0')
        const minutes = date.getMinutes().toString().padStart(2, '0')
        
        return `${year}-${month}-${day} ${hours}:${minutes}`
      } catch (error) {
        console.error('日期格式化错误:', error)
        return dateTime
      }
    },
    
    // 获取状态标签类型
    getStatusType(status) {
      const typeMap = {
        0: 'info',    // 草稿
        1: 'success', // 已发布
        2: 'warning'  // 已结束
      }
      return typeMap[status] || 'info'
    },
    
    // 获取难度标签类型
    getDifficultyType(difficulty) {
      const typeMap = {
        1: 'success', // 简单
        2: 'info',    // 较易
        3: '',        // 中等
        4: 'warning', // 较难
        5: 'danger'   // 困难
      }
      return typeMap[difficulty] || ''
    },
    
    // 打印试卷
    handlePrint() {
      this.$message.success('正在准备打印...')
    },
    
    // 返回
    handleBack() {
      this.$router.go(-1)
    }
  }
}
</script>

<style lang="scss" scoped>
.exam-preview-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
  position: relative;
  
  .exam-header {
    background: white;
    border-radius: 12px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
    margin-bottom: 20px;
    padding: 30px 40px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    
    .header-content {
      flex: 1;
      
      .exam-title {
        margin: 0 0 10px 0;
        font-size: 28px;
        font-weight: 600;
        color: #303133;
        line-height: 1.3;
      }
      
      .exam-subtitle {
        font-size: 16px;
        color: #606266;
        margin-bottom: 20px;
        padding-left: 2px;
      }
      
      .exam-meta-info {
        background: #f8f9fa;
        border-radius: 8px;
        padding: 20px;
        margin-bottom: 20px;
        
        .meta-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 15px;
          
          .meta-item {
            display: flex;
            align-items: center;
            font-size: 14px;
            
            .meta-icon {
              color: #409EFF;
              font-size: 16px;
              margin-right: 8px;
            }
            
            .meta-label {
              color: #606266;
              margin-right: 5px;
            }
            
            .meta-value {
              color: #303133;
              font-weight: 500;
            }
            
            ::v-deep .el-tag {
              margin-left: 5px;
            }
          }
        }
      }
      
      .exam-settings {
        .setting-tag {
          margin-right: 8px;
          margin-bottom: 8px;
        }
      }
    }
    
    .header-actions {
      margin-left: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      
      .el-button {
        min-width: 100px;
      }
    }
  }
  
  .questions-container {
    background: white;
    border-radius: 12px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
    padding: 40px;
    
    .question-item {
      margin-bottom: 40px;
      
      .question-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        padding-bottom: 15px;
        border-bottom: 2px solid #f0f0f0;
        
        .question-number {
          display: flex;
          align-items: center;
          gap: 12px;
          
          .number-circle {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 6px 15px;
            border-radius: 20px;
            font-size: 15px;
            font-weight: 500;
          }
          
          .question-score {
            background: #67C23A;
            color: white;
            padding: 4px 10px;
            border-radius: 4px;
            font-size: 13px;
            font-weight: 500;
          }
        }
        
        .question-meta {
          display: flex;
          align-items: center;
          gap: 10px;
          
          .knowledge-tags {
            ::v-deep .el-tag {
              margin-right: 5px;
            }
          }
        }
      }
      
      .question-content {
        .question-image {
          margin-bottom: 20px;
          text-align: center;
          
          .image-error {
            display: flex;
            align-items: center;
            justify-content: center;
            color: #909399;
            font-size: 14px;
            
            i {
              margin-right: 5px;
            }
          }
        }
        
        .content-container {
          margin-bottom: 20px;
          
          .content-text {
            font-size: 16px;
            line-height: 1.8;
            color: #303133;
            min-height: 60px;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            margin-bottom: 15px;
            
            ::v-deep .blank-highlight {
              display: inline-block;
              min-width: 80px;
              height: 24px;
              line-height: 24px;
              text-align: center;
              background: #409EFF;
              color: white;
              border-radius: 4px;
              margin: 0 5px;
              padding: 0 10px;
              font-weight: bold;
            }
            
            ::v-deep .param-highlight {
              display: inline-block;
              background: #E6A23C;
              color: white;
              padding: 2px 8px;
              border-radius: 4px;
              margin: 0 2px;
              font-weight: bold;
            }
            
            // LaTeX 样式
            ::v-deep .katex {
              font-size: 1.1em;
              
              .katex-html {
                display: inline;
              }
              
              .base {
                margin: 0 2px;
              }
            }
          }
          
          .random-question-actions {
            display: flex;
            align-items: center;
            gap: 15px;
            padding: 10px 0;
            
            .parameters-status {
              font-size: 13px;
              color: #909399;
            }
          }
        }
        
        .parameters-section {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 15px;
          margin: 20px 0;
          
          h4 {
            margin: 0 0 10px 0;
            color: #409EFF;
            font-size: 15px;
          }
          
          .parameters-grid {
            display: flex;
            flex-wrap: wrap;
            gap: 15px;
            
            .parameter-item {
              display: flex;
              align-items: center;
              background: white;
              padding: 8px 12px;
              border-radius: 6px;
              border: 1px solid #e4e7ed;
              
              .param-name {
                color: #606266;
                margin-right: 5px;
              }
              
              .param-value {
                color: #303133;
                font-weight: 500;
                font-size: 16px;
                margin-right: 8px;
              }
              
              .param-range {
                font-size: 12px;
                color: #909399;
              }
            }
          }
        }
        
        .answer-section {
          background: #e8f4ff;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
          border-left: 4px solid #409EFF;
          
          h4 {
            margin: 0 0 15px 0;
            color: #409EFF;
            font-size: 16px;
            display: flex;
            align-items: center;
            
            &::before {
              content: '🔍';
              margin-right: 8px;
            }
          }
          
          .regular-answers, .formula-section, .actual-answers {
            margin-bottom: 15px;
            
            .answer-item, .formula-item, .actual-item {
              display: flex;
              align-items: center;
              margin-bottom: 8px;
              padding: 8px 12px;
              background: rgba(255, 255, 255, 0.9);
              border-radius: 6px;
              
              .answer-number, .formula-number, .actual-number {
                color: #606266;
                margin-right: 8px;
                min-width: 60px;
              }
              
              .answer-content, .formula-content, .actual-content {
                color: #303133;
                font-weight: 500;
              }
              
              .latex-formula {
                font-family: 'KaTeX_Main', 'Times New Roman', serif;
              }
            }
          }
          
          .formula-title, .actual-title {
            font-weight: 500;
            color: #409EFF;
            margin: 10px 0 8px 0;
            font-size: 14px;
          }
        }
        
        .remark-section {
          background: #f0f9eb;
          border-radius: 8px;
          padding: 15px;
          margin-top: 20px;
          border-left: 4px solid #67C23A;
          
          h4 {
            margin: 0 0 10px 0;
            color: #67C23A;
            font-size: 15px;
          }
          
          p {
            margin: 0;
            color: #606266;
            line-height: 1.6;
          }
        }
      }
      
      .question-divider {
        height: 1px;
        background: linear-gradient(90deg, transparent, #e4e7ed, transparent);
        margin-top: 30px;
      }
    }
    
    .exam-statistics {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      padding: 25px;
      margin-top: 40px;
      color: white;
      
      h3 {
        margin: 0 0 20px 0;
        font-size: 20px;
        text-align: center;
      }
      
      .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 20px;
        
        .stat-item {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          padding: 20px;
          text-align: center;
          backdrop-filter: blur(10px);
          
          .stat-label {
            font-size: 13px;
            opacity: 0.9;
            margin-bottom: 8px;
          }
          
          .stat-value {
            font-size: 24px;
            font-weight: 600;
          }
        }
      }
    }
  }
  
  .page-footer {
    background: white;
    border-radius: 12px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
    margin-top: 20px;
    padding: 20px 40px;
    
    .footer-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .footer-text {
        font-size: 13px;
        color: #909399;
        
        p {
          margin: 2px 0;
        }
      }
      
      .footer-actions {
        display: flex;
        gap: 20px;
      }
    }
  }
  
  .loading-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    
    .loading-card {
      background: white;
      border-radius: 12px;
      padding: 40px;
      text-align: center;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
      
      .loading-content {
        .loading-icon {
          font-size: 40px;
          color: #409EFF;
          margin-bottom: 20px;
        }
        
        p {
          margin: 0;
          color: #606266;
          font-size: 16px;
        }
      }
    }
  }
  
  // 响应式设计
  @media (max-width: 768px) {
    padding: 10px;
    
    .exam-header {
      padding: 20px;
      flex-direction: column;
      
      .header-content {
        width: 100%;
      }
      
      .header-actions {
        width: 100%;
        margin-left: 0;
        margin-top: 20px;
        flex-direction: row;
        justify-content: center;
        flex-wrap: wrap;
      }
    }
    
    .questions-container {
      padding: 20px;
      
      .question-header {
        flex-direction: column;
        align-items: flex-start !important;
        gap: 10px;
      }
      
      .content-container {
        .random-question-actions {
          flex-direction: column;
          align-items: flex-start;
        }
      }
    }
    
    .page-footer {
      padding: 20px;
      
      .footer-content {
        flex-direction: column;
        gap: 15px;
        text-align: center;
      }
    }
  }
}


// LaTeX 相关样式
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
  
  &:hover {
    background-color: #fde2e2;
  }
}

// 确保 KaTeX 渲染的公式样式正确
::v-deep .katex {
  font-size: 1.1em;
  
  .katex-html {
    white-space: nowrap;
  }
  
  .base {
    margin: 0.2em 0;
  }
  
  // 块级公式样式
  &.katex-display {
    display: block;
    text-align: center;
    margin: 1em 0;
    overflow: auto hidden;
    
    .katex {
      display: inline-block;
      text-align: initial;
    }
  }
  
  // 行内公式样式
  &:not(.katex-display) {
    .katex-html {
      display: inline-block;
    }
  }
}

// 题目内容中的 LaTeX
.content-text {
  ::v-deep .katex {
    // 行内公式
    &:not(.katex-display) {
      font-size: 1.05em;
      margin: 0 0.1em;
    }
    
    // 块级公式
    &.katex-display {
      margin: 0.8em 0;
      padding: 0.5em;
      background-color: #f8f9fa;
      border-radius: 6px;
      border-left: 4px solid #409EFF;
    }
  }
  
  // 在 LaTeX 公式中的参数高亮
  .param-highlight {
    ::v-deep .katex {
      .mord {
        color: #E6A23C;
        font-weight: bold;
      }
    }
  }
}
</style>

<!-- 全局 KaTeX 样式 -->
<style>
/* 确保 KaTeX 字体正确加载 */
/* @import url('https://cdn.jsdelivr.net/npm/katex@0.13.24/dist/katex.min.css'); */

/* 自定义 KaTeX 样式 */
.katex {
  text-rendering: auto;
}

.katex * {
  border-color: currentColor;
}

/* 修复某些浏览器的渲染问题 */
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
}

</style>

<!-- 添加 LaTeX 字体样式 -->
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

.katex {
  font: normal 1.21em KaTeX_Main, Times New Roman, serif;
  line-height: 1.2;
  text-indent: 0;
  text-rendering: auto;
}

.katex * {
  -ms-high-contrast-adjust: none !important;
}
</style>