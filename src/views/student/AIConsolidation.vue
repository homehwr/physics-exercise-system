<template>
  <div class="ai-consolidation-page">
    <!-- 固定在顶部的导航栏 -->
    <div class="fixed-header">
      <van-nav-bar
        title="AI智能巩固"
        left-text="返回"
        left-arrow
        @click-left="goBack"
        class="app-nav-bar"
      >
        <template #right>
          <div class="assessment-status">
            <van-tag 
              type="primary" 
              size="small"
              round
            >
              智能巩固
            </van-tag>
          </div>
        </template>
      </van-nav-bar>
    </div>

    <!-- 主内容区域 -->
    <div class="consolidation-content" :style="contentStyle">
      <!-- 错误分析卡片 -->
      <div class="analysis-card">
        <div class="analysis-header">
          <van-icon name="comment-circle-o" color="#3498db" size="20px" />
          <h3 class="analysis-title">AI错因分析</h3>
        </div>
        <div class="analysis-content">
          <p class="analysis-text">{{ errorAnalysis }}</p>
          <div class="analysis-tags">
            <van-tag 
              v-for="(tag, index) in errorTags" 
              :key="index"
              :type="getTagType(index)"
              size="medium"
            >
              {{ tag }}
            </van-tag>
          </div>
        </div>
      </div>

      <!-- 原题回顾（学生做错的题目） -->
      <div class="original-question-card">
        <div class="card-header">
          <van-icon name="replay" color="#e74c3c" size="18px" />
          <h3 class="card-title">原题回顾（您做错的题目）</h3>
          <span class="score-indicator">
            <van-icon name="star-o" size="12px" color="#f39c12" />
            得分: {{ originalScore }}分
          </span>
        </div>
        
        <!-- 题目内容 -->
        <div class="question-content">
          <div class="question-text" v-html="originalQuestion.renderedContent"></div>
          
          <!-- 参数展示 -->
          <div class="parameters-section" v-if="originalQuestion.parameters">
            <div class="parameters-header">
              <van-icon name="setting-o" color="#3498db" size="14px" />
              <span>题目参数</span>
            </div>
            <div class="parameters-grid">
              <div 
                v-for="(value, key) in originalQuestion.parameters" 
                :key="key"
                class="parameter-item"
              >
                <span class="param-name">{{ key }} =</span>
                <span class="param-value">{{ value }}</span>
              </div>
            </div>
          </div>
          
          <!-- 答案对比 -->
          <div class="answer-comparison">
            <h4 class="comparison-title">您的答案 vs 标准答案</h4>
            <div class="comparison-grid">
              <div 
                v-for="(item, index) in answerComparison" 
                :key="index"
                class="comparison-item"
              >
                <div class="comparison-header">
                  <span class="blank-index">填空 {{ index + 1 }}</span>
                  <van-tag 
                    :type="item.isCorrect ? 'success' : 'danger'" 
                    size="mini"
                    round
                  >
                    {{ item.isCorrect ? '正确' : '错误' }}
                  </van-tag>
                </div>
                <div class="comparison-details">
                  <div class="answer-row">
                    <span class="answer-label">您的答案：</span>
                    <span class="answer-value student-answer">{{ item.studentAnswer }}</span>
                  </div>
                  <div class="answer-row">
                    <span class="answer-label">标准答案：</span>
                    <span class="answer-value correct-answer">{{ item.correctAnswer }}</span>
                  </div>
                  <div class="answer-hint" v-if="!item.isCorrect && item.hint">
                    <van-icon name="bulb-o" size="12px" color="#f39c12" />
                    <span>{{ item.hint }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- AI巩固题目（新生成的题目） -->
      <div class="ai-question-card">
        <div class="card-header">
          <div class="header-left">
            <van-icon name="magic" color="#2ecc71" size="20px" />
            <h3 class="card-title">AI针对性巩固练习</h3>
          </div>
          <div class="header-right">
            <van-tag type="warning" size="small">智能生成</van-tag>
          </div>
        </div>
        
        <!-- AI巩固题目内容 -->
        <div class="question-content">
          <!-- 生成说明 -->
          <div class="ai-hint">
            <van-icon name="light" color="#2ecc71" size="14px" />
            <span>AI根据您的错题生成了针对性巩固练习，帮助您强化薄弱知识点</span>
          </div>
          
          <!-- 题目文本 -->
          <div class="question-text" v-html="aiQuestion.renderedContent"></div>
          
          <!-- 题目图片（如果有） -->
          <div class="question-image" v-if="aiQuestion.image">
            <van-image
              fit="contain"
              :src="aiQuestion.image"
              @click="previewImage(aiQuestion.image)"
            />
          </div>
          
          <!-- 巩固题参数 -->
          <div class="parameters-section" v-if="aiQuestion.parameters">
            <div class="parameters-header">
              <van-icon name="setting-o" color="#3498db" size="14px" />
              <span>巩固题参数</span>
              <van-tag type="primary" size="mini" class="new-params-tag">AI生成</van-tag>
            </div>
            <div class="parameters-grid">
              <div 
                v-for="(value, key) in aiQuestion.parameters" 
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
              <van-icon name="edit" color="#3498db" size="16px" />
              <span>填写答案（{{ aiQuestion.blankCount }}空）</span>
            </div>
            
            <div class="answer-inputs">
              <div 
                v-for="(answer, index) in aiAnswers" 
                :key="index"
                class="answer-item"
              >
                <van-field
                  v-model="aiAnswers[index]"
                  :placeholder="getAnswerPlaceholder(index)"
                  size="large"
                  clearable
                  @input="onAnswerInput"
                  :class="{ 'answer-input-active': aiAnswers[index] }"
                >
                  <template #left-icon>
                    <span class="blank-label">空{{ index + 1 }}</span>
                  </template>
                </van-field>
              </div>
            </div>
            
            <!-- 答案提示 -->
            <div class="answer-hints" v-if="showHints">
              <div class="hint-item" v-for="(hint, index) in aiHints" :key="index">
                <van-icon name="info-o" size="12px" color="#3498db" />
                <span>{{ hint }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 底部操作按钮 -->
      <div class="action-buttons">
        <van-button 
          round 
          type="default" 
          size="large"
          @click="showHint"
          :disabled="!hasAnswer"
          class="hint-button"
        >
          <van-icon name="light" />
          获取提示
        </van-button>
        
        <van-button 
          round 
          type="primary" 
          size="large"
          @click="submitAIConsolidation"
          :loading="submitting"
          :disabled="!hasAnswer"
          class="submit-button"
        >
          <van-icon name="success" />
          提交答案
        </van-button>
      </div>
      
      <!-- 提交成功弹窗 -->
      <van-dialog
        v-model="showSuccessDialog"
        title="巩固练习完成"
        show-cancel-button
        confirm-button-text="继续学习"
        cancel-button-text="返回首页"
        @confirm="continueLearning"
        @cancel="goHome"
      >
        <div class="success-dialog">
          <van-icon name="passed" color="#2ecc71" size="48px" />
          <h3 class="success-title">恭喜！巩固练习完成</h3>
          <p class="success-text">您已成功完成AI巩固练习，对薄弱知识点有了更深入的理解。</p>
          <div class="success-stats">
            <div class="stat-item">
              <div class="stat-value">{{ isAICorrect ? '100%' : '部分正确' }}</div>
              <div class="stat-label">正确率</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ aiScore }}分</div>
              <div class="stat-label">得分</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">+10</div>
              <div class="stat-label">知识点掌握度</div>
            </div>
          </div>
        </div>
      </van-dialog>
    </div>
  </div>
</template>

<script>
import { 
  NavBar, 
  Icon, 
  Tag, 
  Button, 
  Field,
  Dialog,
  Toast,
  Image,
  ImagePreview
} from 'vant';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default {
  name: 'AIConsolidation',
  components: {
    [NavBar.name]: NavBar,
    [Icon.name]: Icon,
    [Tag.name]: Tag,
    [Button.name]: Button,
    [Field.name]: Field,
    [Image.name]: Image
  },
  data() {
    return {
      // 页面样式
      contentStyle: {
        paddingTop: '70px',
        paddingBottom: '100px'
      },
      
      // 错误分析
      errorAnalysis: '您在第2、3、4空出现错误。主要问题在于：1. 忽略了放大率公式前的负号；2. 第二次成像时物距计算错误；3. 虚物成像概念模糊。这些都是几何光学中的常见易错点。',
      errorTags: ['符号理解', '物距计算', '虚物成像'],
      
      // 原题回顾数据（学生做错的题目）
      originalScore: 25,
      originalQuestion: {
        // 使用您提供的快速测评题目模板
        content: '焦距为{{f1}}cm的薄透镜L<sub>1</sub>和焦距为{{f2}}cm的薄透镜L<sub>2</sub>，共轴放置在空气中，两者相距{{d}}cm，把一个高为{{h}}cm的物体放在L<sub>1</sub>左侧{{u1}}cm处。<br>（1）物体经透镜L<sub>1</sub>成像后的像距为______cm;像的大小为______cm.<br>(2)最后的像与透镜L<sub>2</sub>的距离为______cm，像的大小为______cm。（以上答案保留到小数点后两位，正负号应符合符号法则）',
        parameters: {
          f1: 15.0,
          f2: -10.0,
          d: 8.0,
          h: 2.0,
          u1: 25.0
        },
        blankCount: 4,
        renderedContent: ''
      },
      answerComparison: [
        {
          studentAnswer: '13.05',
          correctAnswer: '13.05',
          isCorrect: true,
          hint: ''
        },
        {
          studentAnswer: '4.5',  // 错误：忘记了负号
          correctAnswer: '-4.5',
          isCorrect: false,
          hint: '忽略了放大率公式中的负号，表示正立虚像'
        },
        {
          studentAnswer: '4.38',  // 错误：计算了绝对值
          correctAnswer: '-4.38',
          isCorrect: false,
          hint: '第二次成像物距计算错误，应为d-v₁'
        },
        {
          studentAnswer: '-0.57',  // 错误：符号错误
          correctAnswer: '0.57',
          isCorrect: false,
          hint: '最终像高应为正值，表示正立放大'
        }
      ],
      
      // AI巩固题目数据（新生成的题目）
      aiQuestion: {
        // AI新生成的题目，考查相同知识点但参数和表述不同
        content: '两薄凸透镜L₁(f₁={{f1}}cm)、L₂(f₂={{f2}}cm)共轴放置。一高h={{h}}cm的物体经L₁成倒立、放大的实像，此像再经L₂后，在物体同侧形成一个正立、放大的虚像，且最终像高h\'₂={{h2_prime}}cm。求两透镜间距d与初始物距u₁。',
        parameters: {
          f1: 20.0,
          f2: 10.0,
          h: 1.0,
          h2_prime: 2.0
        },
        blankCount: 2,  // 只求d和u₁
        renderedContent: '',
        image: null
      },
      aiHints: [
        '注意凸透镜成像公式：1/u + 1/v = 1/f',
        '第一次成像的像距v₁即为第二次成像的物距（要考虑符号）',
        '最终像高与物体高度的关系：h\'₂/h = (v₁/u₁) × (v₂/u₂)'
      ],
      
      // AI巩固答案
      aiAnswers: ['', ''],
      
      // 状态控制
      showHints: false,
      submitting: false,
      showSuccessDialog: false,
      
      // 模拟结果
      isAICorrect: false,
      aiScore: 75
    };
  },
  computed: {
    hasAnswer() {
      return this.aiAnswers.some(answer => answer && answer.trim() !== '');
    }
  },
  mounted() {
    this.initContent();
  },
  methods: {
    // 初始化内容
    initContent() {
      this.renderOriginalQuestion();
      this.renderAIQuestion();
    },
    
    // 渲染原题内容（学生做错的题目）
    renderOriginalQuestion() {
      let content = this.originalQuestion.content;
      
      // 替换参数占位符
      if (this.originalQuestion.parameters) {
        Object.keys(this.originalQuestion.parameters).forEach(key => {
          const placeholder = `{{${key}}}`;
          const value = this.originalQuestion.parameters[key];
          const regex = new RegExp(this.escapeRegExp(placeholder), 'g');
          content = content.replace(regex, 
            `<span class="param-highlight" data-param="${key}">${value}</span>`);
        });
      }
      
      this.originalQuestion.renderedContent = this.renderQuestionContent(content);
    },
    
    // 渲染AI巩固题目（新生成的题目）
    renderAIQuestion() {
      let content = this.aiQuestion.content;
      
      // 替换参数占位符
      if (this.aiQuestion.parameters) {
        Object.keys(this.aiQuestion.parameters).forEach(key => {
          const placeholder = `{{${key}}}`;
          const value = this.aiQuestion.parameters[key];
          const regex = new RegExp(this.escapeRegExp(placeholder), 'g');
          content = content.replace(regex, 
            `<span class="param-highlight" data-param="${key}">${value}</span>`);
        });
      }
      
      this.aiQuestion.renderedContent = this.renderQuestionContent(content);
    },
    
    // 渲染题目内容（包含LaTeX）
    renderQuestionContent(content) {
      let result = content || '';
      
      // 处理填空
      result = result.replace(/_{6,}/g, '<span class="blank-highlight">__________</span>');
      result = result.replace(/\n/g, '<br>');
      result = this.renderLatexInContentEnhanced(result);
      
      return result;
    },
    
    // 渲染LaTeX公式
    renderLatexInContentEnhanced(content) {
      if (!content || typeof content !== 'string') return content;
      
      try {
        const patterns = [
          { regex: /\$\$([\s\S]*?)\$\$/g, displayMode: true },
          { regex: /(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g, displayMode: false },
          { regex: /\\\[([\s\S]*?)\\\]/g, displayMode: true },
          { regex: /\\\(([\s\S]*?)\\\)/g, displayMode: false }
        ];
        
        patterns.forEach(({ regex, displayMode }) => {
          content = content.replace(regex, (match, formula) => {
            try {
              const cleanFormula = formula.trim();
              return katex.renderToString(cleanFormula, {
                throwOnError: false,
                displayMode: displayMode,
                macros: {
                  "\\RR": "\\mathbb{R}",
                  "\\CC": "\\mathbb{C}",
                  "\\ZZ": "\\mathbb{Z}"
                }
              });
            } catch (error) {
              console.warn('LaTeX渲染失败:', formula.substring(0, 50) + '...', error);
              return match;
            }
          });
        });
        
        return content;
      } catch (error) {
        console.error('处理LaTeX时发生全局错误:', error);
        return content;
      }
    },
    
    // 转义正则表达式特殊字符
    escapeRegExp(string) {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    },
    
    // 获取答案占位符
    getAnswerPlaceholder(index) {
      const placeholders = [
        '请输入透镜间距d',
        '请输入初始物距u₁'
      ];
      return placeholders[index] || '请输入答案';
    },
    
    // 获取标签类型
    getTagType(index) {
      const types = ['primary', 'warning', 'danger'];
      return types[index % types.length];
    },
    
    // 答案输入处理
    onAnswerInput() {
      // 可以添加输入验证逻辑
    },
    
    // 显示提示
    showHint() {
      this.showHints = true;
      Toast.success('已显示解题提示');
    },
    
    // 提交AI巩固练习
    submitAIConsolidation() {
      if (!this.hasAnswer) {
        Toast.fail('请先输入答案');
        return;
      }
      
      this.submitting = true;
      
      // 模拟提交过程
      setTimeout(() => {
        this.submitting = false;
        
        // 计算得分（模拟AI批改）
        this.calculateAIScore();
        
        // 显示成功对话框
        this.showSuccessDialog = true;
        
        Toast.success('巩固练习提交成功');
      }, 1500);
    },
    
    // 计算AI得分（模拟）
    calculateAIScore() {
      // 这里可以添加实际的评分逻辑
      // 目前使用模拟数据
      const correctAnswers = ['15.0', '30.0']; // 正确答案
      let correctCount = 0;
      
      this.aiAnswers.forEach((answer, index) => {
        if (answer === correctAnswers[index]) {
          correctCount++;
        }
      });
      
      this.isAICorrect = (correctCount === this.aiQuestion.blankCount);
      this.aiScore = Math.round((correctCount / this.aiQuestion.blankCount) * 100);
    },
    
    // 继续学习
    continueLearning() {
      this.showSuccessDialog = false;
      Toast.success('即将为您推荐更多练习');
      // 这里可以跳转到更多练习页面
      setTimeout(() => {
        this.goBack();
      }, 1000);
    },
    
    // 返回首页
    goHome() {
      this.showSuccessDialog = false;
      this.$router.push('/');
    },
    
    // 返回上一页
    goBack() {
      this.$router.go(-1);
    },
    
    // 预览图片
    previewImage(url) {
      ImagePreview({
        images: [url],
        closeable: true,
        showIndex: false
      });
    }
  }
};
</script>

<style scoped>
.ai-consolidation-page {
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

.app-nav-bar {
  background: transparent !important;
}

::v-deep .app-nav-bar .van-nav-bar__title,
::v-deep .app-nav-bar .van-nav-bar__text,
::v-deep .app-nav-bar .van-icon {
  color: white !important;
  font-weight: 500;
}

/* 主内容区域 */
.consolidation-content {
  padding: 16px;
  max-width: 800px;
  margin: 0 auto;
}

/* 卡片通用样式 */
.analysis-card,
.original-question-card,
.ai-question-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border: 1px solid #e8f4ff;
}

/* 错误分析卡片 */
.analysis-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.analysis-title {
  margin: 0 0 0 8px;
  font-size: 18px;
  color: #1a5fb4;
  font-weight: 600;
}

.analysis-content {
  margin-top: 8px;
}

.analysis-text {
  font-size: 14px;
  line-height: 1.6;
  color: #2c3e50;
  margin-bottom: 12px;
}

.analysis-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* 原题回顾卡片 */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-title {
  margin: 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
}

.score-indicator {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #e74c3c;
  font-weight: 600;
  background: rgba(231, 76, 60, 0.1);
  padding: 4px 8px;
  border-radius: 12px;
}

/* 题目内容 */
.question-content {
  margin-top: 12px;
}

.question-text {
  font-size: 15px;
  line-height: 1.6;
  color: #2c3e50;
  margin-bottom: 20px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #eaeaea;
}

/* 参数展示 */
.parameters-section {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
  margin: 16px 0;
  border-left: 3px solid #1a5fb4;
  border: 1px solid #e0e0e0;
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
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 10px;
}

.parameter-item {
  display: flex;
  align-items: center;
  background: white;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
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

/* 答案对比 */
.answer-comparison {
  margin-top: 20px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.comparison-title {
  font-size: 15px;
  color: #2c3e50;
  font-weight: 600;
  margin: 0 0 12px 0;
}

.comparison-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.comparison-item {
  background: white;
  border-radius: 8px;
  padding: 12px;
  border: 2px solid transparent;
  transition: all 0.3s ease;
}

.comparison-item .student-answer {
  color: #e74c3c;
  font-weight: bold;
}

.comparison-item .correct-answer {
  color: #2ecc71;
  font-weight: bold;
}

.comparison-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.blank-index {
  font-size: 14px;
  font-weight: 600;
  color: #1a5fb4;
}

.comparison-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.answer-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.answer-label {
  font-size: 13px;
  color: #5d6d7e;
  font-weight: 500;
  min-width: 70px;
}

.answer-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #f39c12;
  margin-top: 4px;
  padding: 6px 8px;
  background: rgba(243, 156, 18, 0.1);
  border-radius: 6px;
}

/* AI提示 */
.ai-hint {
  display: flex;
  align-items: center;
  background: rgba(46, 204, 113, 0.1);
  border: 1px solid rgba(46, 204, 113, 0.2);
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 16px;
  font-size: 13px;
}

.ai-hint .van-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.ai-hint span {
  color: #27ae60;
  font-weight: 500;
}

/* 题目图片 */
.question-image {
  margin: 16px 0;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e0e0e0;
}

.question-image .van-image {
  width: 100%;
  height: auto;
  max-height: 200px;
  object-fit: contain;
}

/* 答案输入区域 */
.answer-section {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-top: 20px;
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

.answer-inputs {
  margin-bottom: 16px;
}

.answer-item {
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

.blank-label {
  min-width: 40px;
  font-weight: 600;
  color: #1a5fb4;
  font-size: 14px;
  margin-right: 10px;
}

/* 答案提示 */
.answer-hints {
  margin-top: 12px;
  padding: 12px;
  background: rgba(52, 152, 219, 0.1);
  border-radius: 8px;
  border: 1px solid rgba(52, 152, 219, 0.2);
}

.hint-item {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
  font-size: 13px;
  color: #3498db;
}

.hint-item:last-child {
  margin-bottom: 0;
}

.hint-item .van-icon {
  margin-right: 6px;
  flex-shrink: 0;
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

.hint-button,
.submit-button {
  flex: 1;
  height: 48px;
  font-weight: 600;
  font-size: 15px;
}

.hint-button {
  background: #f8f9fa;
  color: #f39c12;
  border: 1px solid #f0d8a0;
}

.hint-button .van-icon {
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

/* 成功对话框 */
.success-dialog {
  text-align: center;
  padding: 20px 0;
}

.success-title {
  margin: 16px 0 8px;
  font-size: 18px;
  color: #2c3e50;
  font-weight: 600;
}

.success-text {
  font-size: 14px;
  color: #7f8c8d;
  line-height: 1.5;
  margin-bottom: 20px;
}

.success-stats {
  display: flex;
  justify-content: space-around;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #f0f0f0;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
  color: #1a5fb4;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: #7f8c8d;
}

/* 响应式布局 */
@media (max-width: 480px) {
  .consolidation-content {
    padding: 12px;
    padding-bottom: 120px;
  }
  
  .analysis-card,
  .original-question-card,
  .ai-question-card {
    padding: 14px;
  }
  
  .question-text {
    font-size: 14px;
    padding: 10px;
  }
  
  .parameters-grid {
    grid-template-columns: 1fr;
  }
  
  .action-buttons {
    padding: 12px;
  }
  
  .hint-button,
  .submit-button {
    height: 44px;
    font-size: 14px;
  }
}

@media (max-width: 360px) {
  .action-buttons {
    flex-direction: column;
  }
  
  .hint-button,
  .submit-button {
    width: 100%;
  }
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

.katex-display {
  display: block;
  text-align: center;
  margin: 1em 0;
  overflow: auto hidden;
}

.katex-display .katex-html {
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 2px;
  white-space: nowrap;
}

/* 题目中特殊样式 */
.param-highlight {
  color: #e74c3c;
  font-weight: bold;
  background: rgba(231, 76, 60, 0.1);
  padding: 2px 4px;
  border-radius: 4px;
  margin: 0 2px;
}

.blank-highlight {
  display: inline-block;
  min-width: 60px;
  border-bottom: 2px dashed #3498db;
  color: transparent;
  background: linear-gradient(45deg, rgba(52, 152, 219, 0.1), rgba(46, 204, 113, 0.1));
  margin: 0 4px;
  text-align: center;
  position: relative;
  height: 20px;
  vertical-align: middle;
}

.blank-highlight::after {
  content: '填空';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #3498db;
  font-size: 12px;
  font-weight: 600;
}
</style>