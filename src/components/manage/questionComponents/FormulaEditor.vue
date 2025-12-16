<template>
  <div class="formula-editor">
    <div class="editor-toolbar">
      <el-button-group>
        <el-button size="small" @click="insertText('{{}}')" title="插入参数占位符">
          <i class="el-icon-connection"></i> 参数
        </el-button>
        <el-button size="small" @click="showFormulaEditor" title="插入公式">
          <i class="el-icon-plus"></i> 公式
        </el-button>
        <el-button size="small" @click="insertText('\\n')" title="换行">
          <i class="el-icon-bottom"></i> 换行
        </el-button>
      </el-button-group>
    </div>
    
    <textarea
      ref="editor"
      v-model="content"
      class="editor-textarea"
      :placeholder="placeholder"
      @input="handleInput"
    ></textarea>
    
    <!-- 公式编辑器弹窗 -->
    <el-dialog 
      :visible.sync="showFormulaDialog" 
      title="插入公式" 
      width="700px"
      custom-class="formula-dialog"
    >
      <div class="formula-editor-container">
        <div ref="mathliveEditor" class="mathlive-editor"></div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="showFormulaDialog = false">取消</el-button>
        <el-button type="primary" @click="insertFormula">插入</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'FormulaEditor',
  props: {
    value: String,
    placeholder: String
  },
  data() {
    return {
      content: this.value || '',
      showFormulaDialog: false,
      mathField: null
    };
  },
  watch: {
    value(newVal) {
      if (newVal !== this.content) {
        this.content = newVal;
      }
    }
  },
  methods: {
    // 初始化MathLive
    initMathLive() {
      if (window.MathLive && this.$refs.mathliveEditor) {
        this.mathField = window.MathLive.makeMathField(this.$refs.mathliveEditor, {
          virtualKeyboardMode: 'manual',
          virtualKeyboards: 'all',
          onContentDidChange: () => {}
        });
      }
    },
    
    // 显示公式编辑器
    showFormulaEditor() {
      this.showFormulaDialog = true;
      this.$nextTick(() => {
        if (!this.mathField) this.initMathLive();
      });
    },
    
    // 插入公式
    insertFormula() {
      if (this.mathField) {
        const latex = this.mathField.getValue();
        this.insertText(`$${latex}$`);
      }
      this.showFormulaDialog = false;
    },
    
    // 插入文本
    insertText(text) {
      const textarea = this.$refs.editor;
      if (!textarea) return;
      
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      
      this.content = 
        this.content.substring(0, start) + 
        text + 
        this.content.substring(end);
      
      // 设置光标位置
      this.$nextTick(() => {
        textarea.selectionStart = start + text.length;
        textarea.selectionEnd = start + text.length;
        textarea.focus();
      });
      
      this.handleInput();
    },
    
    // 处理输入
    handleInput() {
      this.$emit('input', this.content);
      this.$emit('update');
    }
  },
  mounted() {
    // 动态加载MathLive库
    if (!window.MathLive) {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/mathlive/dist/mathlive.min.js';
      script.onload = () => {
        console.log('MathLive loaded');
      };
      document.head.appendChild(script);
    }
  }
};
</script>

<style scoped>
.formula-editor {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  transition: border-color 0.2s;
}

.formula-editor:hover {
  border-color: #c0c4cc;
}

.formula-editor:focus-within {
  border-color: #409EFF;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.editor-toolbar {
  padding: 8px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #dcdfe6;
  display: flex;
}

.editor-textarea {
  width: 100%;
  min-height: 200px;
  padding: 15px;
  border: none;
  resize: vertical;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 14px;
  line-height: 1.6;
  color: #333;
}

.editor-textarea:focus {
  outline: none;
}

.formula-editor-container {
  height: 350px;
}

.mathlive-editor {
  width: 100%;
  height: 100%;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 10px;
}
</style>