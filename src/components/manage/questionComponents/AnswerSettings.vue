<template>
  <div class="answer-settings">
    <div v-if="isRandom">
      <el-form-item label="正确答案计算公式" class="formula-item">
        <el-input 
          v-model="formula" 
          placeholder="输入Python计算公式，如: 0.5 * m * v**2"
          @input="updateAnswer"
        />
        <div class="formula-tip">
          <p><i class="el-icon-info"></i> 提示：使用题目参数进行计算，计算结果将作为正确答案</p>
          <p>公式将以Python代码形式保存，例如: <code>0.5 * m * v**2</code></p>
        </div>
      </el-form-item>
    </div>
    
    <div v-else>
      <div v-if="questionType === 1 || questionType === 2">
        <el-form-item :label="questionType === 1 ? '正确选项' : '正确选项（多选）'">
          <el-select 
            v-model="selectedOptions" 
            :multiple="questionType === 2"
            placeholder="请选择正确选项"
            @change="updateAnswer"
          >
            <el-option 
              v-for="option in options" 
              :key="option.value" 
              :label="option.label" 
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="选项设置">
          <div v-for="(option, index) in options" :key="index" class="option-item">
            <el-input 
              v-model="option.label" 
              :placeholder="`选项 ${option.value} 内容`"
              style="width: 85%"
              @input="updateAnswer"
            />
            <el-button 
              v-if="options.length > 2" 
              type="danger" 
              icon="el-icon-delete" 
              circle 
              size="small"
              @click="removeOption(index)"
            />
          </div>
          <el-button type="primary" size="small" @click="addOption">
            <i class="el-icon-plus"></i> 添加选项
          </el-button>
        </el-form-item>
      </div>
      
      <div v-else-if="questionType === 3">
        <el-form-item label="正确答案">
          <el-radio-group v-model="correctAnswer" @change="updateAnswer">
            <el-radio :label="true">正确</el-radio>
            <el-radio :label="false">错误</el-radio>
          </el-radio-group>
        </el-form-item>
      </div>
      
      <div v-else-if="questionType === 4">
        <el-form-item label="填空答案">
          <div v-for="(answer, index) in blankAnswers" :key="index" class="blank-item">
            <el-input 
              v-model="blankAnswers[index]" 
              :placeholder="`填空 ${index + 1} 的答案`"
              @input="updateAnswer"
            />
            <el-button 
              v-if="blankAnswers.length > 1" 
              type="danger" 
              icon="el-icon-delete" 
              circle 
              size="small"
              @click="removeBlank(index)"
            />
          </div>
          <el-button type="primary" size="small" @click="addBlank">
            <i class="el-icon-plus"></i> 添加填空
          </el-button>
        </el-form-item>
      </div>
      
      <div v-else>
        <el-form-item label="参考答案">
          <el-input 
            v-model="correctAnswer" 
            type="textarea" 
            :rows="4" 
            placeholder="输入参考答案..."
            @input="updateAnswer"
          />
        </el-form-item>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AnswerSettings',
  props: {
    questionType: Number,
    isRandom: Boolean,
    value: Object
  },
  data() {
    return {
      // 对于随机题目
      formula: this.value.correct_answer_formula || '',
      
      // 对于非随机题目
      options: [
        { value: 'A', label: '' },
        { value: 'B', label: '' }
      ],
      selectedOptions: [],
      correctAnswer: this.value.correct_answer || '',
      blankAnswers: ['']
    };
  },
  watch: {
    value: {
      handler(newVal) {
        if (this.isRandom) {
          this.formula = newVal.correct_answer_formula || '';
        } else {
          this.correctAnswer = newVal.correct_answer || '';
          
          // 初始化选项数据
          if (this.questionType === 1 || this.questionType === 2) {
            try {
              const answer = newVal.correct_answer || '';
              this.selectedOptions = this.questionType === 1 
                ? [answer] 
                : answer.split(',');
            } catch {
              this.selectedOptions = [];
            }
          }
          
          // 初始化填空数据
          if (this.questionType === 4) {
            try {
              this.blankAnswers = JSON.parse(newVal.correct_answer || '[""]');
            } catch {
              this.blankAnswers = [''];
            }
          }
        }
      },
      deep: true,
      immediate: true
    }
  },
  methods: {
    // 添加选项
    addOption() {
      const nextChar = String.fromCharCode(65 + this.options.length);
      this.options.push({ value: nextChar, label: '' });
      this.updateAnswer();
    },
    
    // 移除选项
    removeOption(index) {
      this.options.splice(index, 1);
      // 如果删除的选项是已选的，从已选中移除
      const removedValue = this.options[index]?.value;
      if (removedValue && this.selectedOptions.includes(removedValue)) {
        this.selectedOptions = this.selectedOptions.filter(
          val => val !== removedValue
        );
      }
      this.updateAnswer();
    },
    
    // 添加填空
    addBlank() {
      this.blankAnswers.push('');
      this.updateAnswer();
    },
    
    // 移除填空
    removeBlank(index) {
      this.blankAnswers.splice(index, 1);
      this.updateAnswer();
    },
    
    // 更新答案
    updateAnswer() {
      let answerValue = '';
      
      if (this.isRandom) {
        answerValue = this.formula;
      } else {
        switch (this.questionType) {
          case 1: // 单选题
            answerValue = this.selectedOptions;
            break;
          case 2: // 多选题
            answerValue = this.selectedOptions.join(',');
            break;
          case 3: // 判断题
            answerValue = this.correctAnswer.toString();
            break;
          case 4: // 填空题
            answerValue = JSON.stringify(this.blankAnswers);
            break;
          default: // 简答题
            answerValue = this.correctAnswer;
        }
      }
      
      const updatedValue = {
        ...this.value,
        correct_answer_formula: this.isRandom ? this.formula : '',
        correct_answer: this.isRandom ? '' : answerValue
      };
      
      this.$emit('input', updatedValue);
      this.$emit('update');
    }
  }
};
</script>

<style scoped>
.answer-settings {
  margin-top: 25px;
}

.formula-item >>> .el-form-item__content {
  display: flex;
  flex-direction: column;
}

.formula-tip {
  margin-top: 8px;
  font-size: 13px;
  color: #909399;
  line-height: 1.5;
}

.formula-tip p {
  margin: 3px 0;
}

.formula-tip code {
  background-color: #f1f1f1;
  padding: 2px 5px;
  border-radius: 3px;
  font-family: monospace;
  color: #e83e8c;
}

.option-item, .blank-item {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.option-item .el-button, .blank-item .el-button {
  margin-left: 10px;
}
</style>