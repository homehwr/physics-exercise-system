<template>
  <div class="question-template-container">
    <div class="header">
      <h1>创建题目模板</h1>
      <div class="actions">
        <el-button type="primary" @click="saveTemplate">保存模板</el-button>
        <el-button @click="resetForm">重置</el-button>
      </div>
    </div>
    
    <div class="editor-layout">
      <!-- 左侧属性面板 -->
      <div class="properties-panel">
        <div class="panel-header">
          <i class="el-icon-setting"></i>
          <span>题目属性</span>
        </div>
        <el-form label-position="top">
          <el-form-item label="题目类型" class="form-item-enhanced">
            <el-select v-model="template.question_type" placeholder="请选择题型">
              <el-option 
                v-for="type in questionTypes" 
                :key="type.value" 
                :label="type.label" 
                :value="type.value"
              />
            </el-select>
          </el-form-item>
          
          <el-form-item label="难度等级" class="form-item-enhanced">
            <el-rate 
              v-model="template.difficulty" 
              :max="5" 
              show-text 
              :texts="['简单', '较易', '中等', '较难', '困难']"
            />
          </el-form-item>
          
          <el-form-item label="关联知识点" class="form-item-enhanced">
            <el-select 
              v-model="template.knowledge" 
              multiple 
              filterable 
              allow-create 
              placeholder="输入或选择知识点"
            >
              <el-option 
                v-for="item in knowledgeOptions" 
                :key="item" 
                :label="item" 
                :value="item"
              />
            </el-select>
          </el-form-item>
          
          <el-form-item label="随机参数题目" class="form-item-enhanced">
            <el-switch 
              v-model="template.if_random" 
              active-text="是" 
              inactive-text="否" 
              active-color="#409EFF"
            />
          </el-form-item>
          
          <ParameterSettings 
            v-if="template.if_random"
            v-model="template.parameter_rules"
            @update="updatePreview"
          />
        </el-form>
      </div>
      
      <!-- 中央编辑区 -->
      <div class="editor-area">
        <div class="panel-header">
          <i class="el-icon-edit"></i>
          <span>题目编辑</span>
        </div>
        <el-form label-position="top">
          <el-form-item label="题目内容" class="form-item-enhanced">
            <FormulaEditor 
              v-model="template.template_content" 
              placeholder="请输入题目内容..."
              @update="updatePreview"
            />
          </el-form-item>
          
          <AnswerSettings 
            :question-type="template.question_type"
            :is-random="template.if_random"
            v-model="template"
            @update="updatePreview"
          />
        </el-form>
      </div>
      
      <!-- 右侧预览区 -->
      <div class="preview-panel">
        <div class="panel-header">
          <i class="el-icon-view"></i>
          <span>题目预览</span>
        </div>
        <PreviewPanel 
          :template="template" 
          :preview-data="previewData"
          @refresh="refreshPreview"
        />
      </div>
    </div>
  </div>
</template>

<script>
import FormulaEditor from '../manage/questionComponents/FormulaEditor.vue';
import ParameterSettings from '../manage/questionComponents/ParameterSettings.vue';
import AnswerSettings from '../manage/questionComponents/AnswerSettings.vue';
import PreviewPanel from '../manage/questionComponents/PreviewPanel.vue';

export default {
  name: 'CreateQuestionTemplate',
  components: {
    FormulaEditor,
    ParameterSettings,
    AnswerSettings,
    PreviewPanel
  },
  data() {
    return {
      // 题目类型选项
      questionTypes: [
        { value: 1, label: '单选题' },
        { value: 2, label: '多选题' },
        { value: 3, label: '判断题' },
        { value: 4, label: '填空题' },
        { value: 5, label: '简答题' }
      ],
      
      // 知识点选项（示例）
      knowledgeOptions: [
        '力学', '电磁学', '光学', '热学', '原子物理', '相对论'
      ],
      
      // 题目模板数据
      template: {
        if_random: false,
        template_content: '',
        parameter_rules: [],
        correct_answer_formula: '',
        correct_answer: '',
        question_type: 4, // 默认填空题
        difficulty: 3,
        knowledge: [],
        create_time: new Date()
      },
      
      // 预览数据
      previewData: {
        parameters: {},
        renderedContent: '',
        answerPreview: ''
      }
    };
  },
  mounted() {
    // 初始化预览
    this.updatePreview();
    
    // 加载MathLive库
    this.loadMathLive();
  },
  watch: {
    'template.question_type': function() {
      // 重置答案相关字段
      this.template.correct_answer = '';
      this.template.correct_answer_formula = '';
      this.updatePreview();
    },
    'template.if_random': function() {
      if (!this.template.if_random) {
        this.template.parameter_rules = [];
      }
      this.updatePreview();
    }
  },
  methods: {
    // 加载MathLive库
    loadMathLive() {
      if (!window.MathLive) {
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/mathlive/dist/mathlive.min.js';
        script.onload = () => {
          console.log('MathLive loaded successfully');
        };
        document.head.appendChild(script);
      }
    },
    
    // 更新预览
    updatePreview() {
      // 这里会实现预览逻辑
      // 1. 解析模板内容中的参数占位符
      // 2. 生成随机参数值（如果是随机题目）
      // 3. 渲染题目内容
      // 4. 计算答案预览
      
      // 示例预览数据
      this.previewData = {
        parameters: { m: 5, v: 3 },
        renderedContent: '一个质量为5kg的物体，以3m/s的速度运动，其动能为______。',
        answerPreview: '22.5J'
      };
    },
    
    // 刷新预览
    refreshPreview() {
      console.log('Refreshing preview...');
      this.updatePreview();
    },
    
    // 保存模板
    saveTemplate() {
      try {
        // 验证表单数据
        if (!this.template.template_content.trim()) {
          this.$message.error('题目内容不能为空');
          return;
        }
        
        if (this.template.if_random) {
          if (!this.template.correct_answer_formula) {
            this.$message.error('请填写正确答案计算公式');
            return;
          }
          
          if (!this.template.parameter_rules || this.template.parameter_rules.length === 0) {
            this.$message.error('请至少添加一个参数规则');
            return;
          }
        } else {
          if (!this.template.correct_answer) {
            this.$message.error('请填写正确答案');
            return;
          }
        }
        
        // 构建提交数据
        const formData = {
          ...this.template,
          knowledge: this.template.knowledge.join(',')
        };
        
        console.log('Saving template:', formData);
        
        // 调用API保存数据
        // await saveQuestionTemplateAPI(formData);
        
        this.$message.success('题目模板保存成功');
        this.resetForm();
      } catch (error) {
        this.$message.error(`保存失败: ${error.message}`);
      }
    },
    
    // 重置表单
    resetForm() {
      this.template = {
        if_random: false,
        template_content: '',
        parameter_rules: [],
        correct_answer_formula: '',
        correct_answer: '',
        question_type: 4,
        difficulty: 3,
        knowledge: [],
        create_time: new Date()
      };
      this.updatePreview();
      this.$message.success('表单已重置');
    }
  }
};
</script>

<style scoped>
.question-template-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
}

.header h1 {
  font-size: 24px;
  color: #303133;
  margin: 0;
}

.actions {
  display: flex;
  gap: 10px;
}

.editor-layout {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  height: auto;
}

.properties-panel,
.editor-area,
.preview-panel {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  margin-bottom: 20px;
}

.panel-header {
  padding: 15px 20px;
  background-color: #409EFF;
  color: white;
  font-size: 16px;
  font-weight: bold;
  display: flex;
  align-items: center;
}

.panel-header i {
  margin-right: 8px;
  font-size: 18px;
}

.properties-panel {
  flex: 1 1 450px;
  min-width: 400px;
}

.editor-area {
  flex: 2 1 45500px;
}

.preview-panel {
  flex: 1 1 400px;
  min-width: 300px;
}

.el-form {
  padding: 20px;
  flex: 1;
  overflow-y: auto;
}

.form-item-enhanced {
  margin-bottom: 25px;
}

.form-item-enhanced >>> .el-form-item__label {
  font-weight: 600;
  color: #606266;
  padding-bottom: 8px;
}

/* 中等屏幕尺寸 (992px - 1200px) */
@media (max-width: 1200px) {
  .editor-layout {
    gap: 15px;
  }
  
  .properties-panel,
  .preview-panel {
    flex: 1 1 50%;
    min-width: 280px;
  }
  
  .editor-area {
    flex: 1 1 100%;
    order: 3;
  }
}

/* 小屏幕尺寸 (768px - 992px) */
@media (max-width: 992px) {
  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .editor-layout {
    gap: 15px;
  }
  
  .properties-panel,
  .preview-panel {
    flex: 1 1 100%;
    min-width: 100%;
  }
  
  .editor-area {
    order: 2;
  }
  
  .preview-panel {
    order: 3;
  }
}

/* 超小屏幕尺寸 (<768px) */
@media (max-width: 768px) {
  .question-template-container {
    padding: 15px;
  }
  
  .header h1 {
    font-size: 20px;
  }
  
  .actions {
    width: 100%;
    justify-content: flex-end;
  }
  
  .panel-header {
    padding: 12px 15px;
    font-size: 15px;
  }
  
  .el-form {
    padding: 15px;
  }
  
  .form-item-enhanced {
    margin-bottom: 20px;
  }
}
</style>