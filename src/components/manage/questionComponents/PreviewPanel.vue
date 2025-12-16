<template>
  <div class="preview-panel">
    <div class="preview-content">
      <div class="question-preview">
        <div v-html="renderedContent"></div>
      </div>
      
      <div v-if="previewData.answerPreview" class="answer-preview">
        <div class="preview-header">
          <i class="el-icon-success"></i>
          <span>答案预览</span>
        </div>
        <div class="answer-value">{{ previewData.answerPreview }}</div>
      </div>
      
      <div v-if="template.if_random" class="parameters-preview">
        <div class="preview-header">
          <i class="el-icon-data-analysis"></i>
          <span>参数示例</span>
        </div>
        <div class="parameters-grid">
          <div v-for="(value, key) in previewData.parameters" :key="key" class="parameter-item">
            <span class="param-name">{{ key }}</span>
            <span class="param-value">{{ value }}</span>
          </div>
        </div>
      </div>
    </div>
    
    <div class="preview-actions">
      <el-button type="primary" size="small" @click="refresh">
        <i class="el-icon-refresh"></i> 刷新预览
      </el-button>
    </div>
  </div>
</template>

<script>
import MathDisplay from './MathDisplay.vue';

export default {
  name: 'PreviewPanel',
  components: {
    MathDisplay
  },
  props: {
    template: Object,
    previewData: Object
  },
  computed: {
    // 渲染题目内容（处理公式和参数）
    renderedContent() {
      if (!this.template.template_content) return '';
      
      let content = this.template.template_content;
      
      // 替换参数占位符
      if (this.template.if_random && this.previewData.parameters) {
        for (const [key, value] of Object.entries(this.previewData.parameters)) {
          const regex = new RegExp(`{{${key}}}`, 'g');
          content = content.replace(regex, value);
        }
      }
      
      // 渲染LaTeX公式
      content = content.replace(/\$(.*?)\$/g, (match, latex) => {
        return `<math-display :latex="'${latex}'" />`;
      });
      
      return content;
    }
  },
  methods: {
    refresh() {
      this.$emit('refresh');
    }
  }
};
</script>

<style scoped>
.preview-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.preview-content {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
}

.question-preview {
  font-size: 16px;
  line-height: 1.8;
  padding: 20px;
  background: white;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
  margin-bottom: 20px;
  border-left: 4px solid #409EFF;
}

.answer-preview,
.parameters-preview {
  margin-top: 20px;
  padding: 20px;
  background: white;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}

.preview-header {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
  font-weight: bold;
  color: #303133;
}

.preview-header i {
  margin-right: 8px;
  font-size: 18px;
  color: #409EFF;
}

.answer-value {
  font-size: 18px;
  font-weight: bold;
  color: #67C23A;
  padding: 10px;
  background: #f0f9eb;
  border-radius: 4px;
  text-align: center;
}

.parameters-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 15px;
}

.parameter-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
}

.param-name {
  font-weight: bold;
  color: #606266;
  margin-bottom: 5px;
}

.param-value {
  font-size: 18px;
  font-weight: bold;
  color: #409EFF;
}

.preview-actions {
  padding: 15px;
  text-align: center;
  border-top: 1px solid #ebeef5;
}
</style>