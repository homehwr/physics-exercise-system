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
          
          <!-- 参数设置组件 -->
          <div v-if="template.if_random" class="parameter-settings">
            <div class="header">
              <h3>参数规则设置</h3>
              <el-button type="primary" size="small" @click="addParameter">
                <i class="el-icon-plus"></i> 添加参数
              </el-button>
            </div>
            
            <div v-if="template.parameter_rules.length === 0" class="empty-tip">
              <el-empty description="暂无参数规则" :image-size="80">
                <p>请添加参数并设置范围</p>
              </el-empty>
            </div>
            
            <el-table 
              v-else
              :data="template.parameter_rules" 
              border 
              style="width: 100%"
              class="parameter-table"
            >
              <el-table-column label="参数名" width="150">
                <template slot-scope="{ row }">
                  <el-input 
                    v-model="row.name" 
                    placeholder="如: m, v" 
                    size="small"
                    @change="updatePreview"
                  />
                </template>
              </el-table-column>
              
              <el-table-column label="最小值" width="150">
                <template slot-scope="{ row }">
                  <el-input-number 
                    v-model="row.min" 
                    :step="0.1" 
                    size="small"
                    controls-position="right"
                    @change="updatePreview"
                  />
                </template>
              </el-table-column>
              
              <el-table-column label="最大值" width="150">
                <template slot-scope="{ row }">
                  <el-input-number 
                    v-model="row.max" 
                    :step="0.1" 
                    size="small"
                    controls-position="right"
                    @change="updatePreview"
                  />
                </template>
              </el-table-column>
              
              <el-table-column label="步长" width="150">
                <template slot-scope="{ row }">
                  <el-input-number 
                    v-model="row.step" 
                    :step="0.1" 
                    :min="0.1" 
                    size="small"
                    controls-position="right"
                    @change="updatePreview"
                  />
                </template>
              </el-table-column>
              
              <el-table-column label="操作" width="80">
                <template slot-scope="{ $index }">
                  <el-button 
                    type="danger" 
                    icon="el-icon-delete" 
                    circle 
                    size="small"
                    @click="removeParameter($index)"
                  />
                </template>
              </el-table-column>
            </el-table>
            
            <div class="usage-tip">
              <p><i class="el-icon-info"></i> 使用提示：</p>
              <p>1. 在题目内容中使用 <code>{{参数名}}</code> 格式插入参数占位符</p>
              <p>2. 例如：质量为 <code>{{m}}</code> kg 的物体</p>
              <p>3. 在正确答案计算公式中直接使用参数名进行计算</p>
            </div>
          </div>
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
            <!-- 富文本编辑器 -->
            <div class="rich-text-editor">
              <div class="editor-toolbar">
                <el-button-group>
                  <el-button size="small" @click="insertParameter" title="插入参数占位符">
                    <i class="el-icon-connection"></i> 参数
                  </el-button>
                  <el-button size="small" @click="insertText('\\n')" title="换行">
                    <i class="el-icon-bottom"></i> 换行
                  </el-button>
                </el-button-group>
              </div>
              
              <!-- 正确的 wangEditor 组件使用方式 -->
              <div class="editor-wrapper">
                <Toolbar
                  :editor="editorRef"
                  :defaultConfig="toolbarConfig"
                  :mode="mode"
                  style="border-bottom: 1px solid #ccc"
                />
                <Editor
                  :defaultConfig="editorConfig"
                  :mode="mode"
                  v-model="template.template_content"
                  @onCreated="handleCreated"
                  @onChange="handleChange"
                  style="height: 400px; overflow-y: hidden;"
                />
              </div>
            </div>
          </el-form-item>
          
          <!-- 独立的图片上传区域 -->
          <el-form-item label="题目配图（可选）" class="form-item-enhanced">
            <div class="image-upload-section">
              <el-upload
                class="image-uploader"
                action="/api/upload"
                :show-file-list="false"
                :before-upload="beforeImageUpload"
                :on-success="handleImageSuccess"
                :on-error="handleImageError"
              >
                <img v-if="template.question_image" :src="template.question_image" class="uploaded-image">
                <div v-else class="uploader-placeholder">
                  <i class="el-icon-plus"></i>
                  <div class="upload-text">点击上传图片</div>
                </div>
              </el-upload>
              
              <div v-if="template.question_image" class="image-actions">
                <el-button size="small" @click="handleImageRemove">
                  <i class="el-icon-delete"></i> 移除图片
                </el-button>
              </div>
              
              <div class="image-tip">
                <p><i class="el-icon-info"></i> 每个题目最多上传一张图片，用于辅助说明题目内容</p>
                <p>支持 JPG、PNG 格式，图片大小不超过 2MB</p>
              </div>
            </div>
          </el-form-item>
          
          <!-- 答案设置组件 -->
          <div class="answer-settings">
            <div v-if="template.if_random">
              <el-form-item label="正确答案计算公式" class="formula-item">
                <el-input 
                  v-model="template.correct_answer_formula" 
                  placeholder="输入Python计算公式，如: 0.5 * m * v**2"
                  @input="updatePreview"
                />
                <div class="formula-tip">
                  <p><i class="el-icon-info"></i> 提示：使用题目参数进行计算，计算结果将作为正确答案</p>
                  <p>公式将以Python代码形式保存，例如: <code>0.5 * m * v**2</code></p>
                </div>
              </el-form-item>
            </div>
            
            <div v-else>
              <div v-if="template.question_type === 1 || template.question_type === 2">
                <el-form-item :label="template.question_type === 1 ? '正确选项' : '正确选项（多选）'">
                  <el-select 
                    v-model="selectedOptions" 
                    :multiple="template.question_type === 2"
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
              
              <div v-else-if="template.question_type === 3">
                <el-form-item label="正确答案">
                  <el-radio-group v-model="correctAnswer" @change="updateAnswer">
                    <el-radio :label="true">正确</el-radio>
                    <el-radio :label="false">错误</el-radio>
                  </el-radio-group>
                </el-form-item>
              </div>
              
              <div v-else-if="template.question_type === 4">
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
                    v-model="template.correct_answer" 
                    type="textarea" 
                    :rows="4" 
                    placeholder="输入参考答案..."
                    @input="updateAnswer"
                  />
                </el-form-item>
              </div>
            </div>
          </div>
        </el-form>
      </div>
      
      <!-- 右侧预览区 -->
      <div class="preview-panel">
        <div class="panel-header">
          <i class="el-icon-view"></i>
          <span>题目预览</span>
        </div>
        <div class="preview-panel-content">
          <div class="preview-content">
            <div class="question-preview">
              <div v-if="template.question_image" class="preview-image">
                <img :src="template.question_image" alt="题目配图">
              </div>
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
            <el-button type="primary" size="small" @click="refreshPreview">
              <i class="el-icon-refresh"></i> 刷新预览
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
// 正确的导入方式
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import { Boot } from '@wangeditor/editor'
import formulaModule from '@wangeditor/plugin-formula'

// 注册公式插件
Boot.registerModule(formulaModule)

export default {
  name: 'CreateQuestionTemplate',
  components: {
    Editor,
    Toolbar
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
        question_image: '', // 新增：题目配图URL
        create_time: new Date()
      },
      
      // 预览数据
      previewData: {
        parameters: {},
        renderedContent: '',
        answerPreview: ''
      },
      
      // 编辑器相关
      editorRef: null,
      mode: 'default',
      
      // 编辑器配置
      editorConfig: {
        placeholder: '请输入题目内容...',
        MENU_CONF: {
          // 上传图片配置
          uploadImage: {
            server: '/api/upload',
            fieldName: 'image',
            maxFileSize: 2 * 1024 * 1024, // 2M
            allowedFileTypes: ['image/*'],
            onSuccess(file, res) {
              console.log(`${file.name} 上传成功`, res)
            },
            onFailed(file, res) {
              console.log(`${file.name} 上传失败`, res)
            },
            onError(file, err, res) {
              console.log(`${file.name} 上传出错`, err, res)
            },
          },
          // 插入公式配置
          insertFormula: {
            // 可以留空使用默认配置
          }
        }
      },
      
      // 工具栏配置
      toolbarConfig: {
        toolbarKeys: [
          'headerSelect',
          '|',
          'bold',
          'italic',
          'underline',
          'through',
          '|',
          'color',
          'bgColor',
          '|',
          'fontSize',
          'fontFamily',
          'lineHeight',
          '|',
          'bulletedList',
          'numberedList',
          'todo',
          '|',
          'emotion',
          'insertLink',
          'insertImage',
          'insertTable',
          'codeBlock',
          'divider',
          '|',
          'insertFormula', // 插入公式
          '|',
          'undo',
          'redo'
        ]
      },
      
      // 答案设置相关
      options: [
        { value: 'A', label: '' },
        { value: 'B', label: '' }
      ],
      selectedOptions: [],
      correctAnswer: '',
      blankAnswers: ['']
    };
  },
  computed: {
    // 渲染题目内容（处理公式和参数）
    renderedContent() {
      if (!this.template.template_content) return '请输入题目内容...';
      
      let content = this.template.template_content;
      
      // 处理换行符
      content = content.replace(/\\n/g, '<br>');
      
      // 替换参数占位符
      if (this.template.if_random && this.previewData.parameters) {
        // 先处理所有已定义的参数
        this.template.parameter_rules.forEach(rule => {
          if (rule.name && this.previewData.parameters[rule.name] !== undefined) {
            const regex = new RegExp(`\\{\\{${rule.name}\\}\\}`, 'g');
            content = content.replace(regex, this.previewData.parameters[rule.name]);
          }
        });
        
        // 再处理剩余的未定义参数占位符（显示为红色提示）
        content = content.replace(/\{\{(\w+)\}\}/g, (match, paramName) => {
          return `<span class="param-error">[未定义参数: ${paramName}]</span>`;
        });
      } else {
        // 非随机题目或没有参数时，直接显示占位符格式
        content = content.replace(/\{\{(\w+)\}\}/g, '<span class="param-placeholder">$&</span>');
      }
      
      return content;
    }
  },
  mounted() {
    // 初始化预览
    this.updatePreview();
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
    // 编辑器创建回调 - 修复：正确的回调函数名
    handleCreated(editor) {
      this.editorRef = editor;
      console.log('Editor created:', editor);
    },
    
    // 编辑器内容变化回调 - 修复：正确的回调函数名
    handleChange(editor) {
      console.log('Content changed:', editor.getHtml());
      this.updatePreview();
    },
    
    // 更新预览
    updatePreview() {
      // 生成随机参数值（如果是随机题目）
      if (this.template.if_random) {
        this.generateRandomParameters();
      }
      
      // 计算答案预览
      this.calculateAnswerPreview();
    },
    
    // 生成随机参数
    generateRandomParameters() {
      const parameters = {};
      this.template.parameter_rules.forEach(rule => {
        if (rule.name && rule.min !== undefined && rule.max !== undefined) {
          // 根据步长生成随机值
          const steps = Math.floor((rule.max - rule.min) / rule.step) + 1;
          const randomStep = Math.floor(Math.random() * steps);
          const value = rule.min + randomStep * rule.step;
          // 保留2位小数
          parameters[rule.name] = Math.round(value * 100) / 100;
        }
      });
      this.previewData.parameters = parameters;
    },
    
    // 计算答案预览
    calculateAnswerPreview() {
      if (this.template.if_random) {
        // 对于随机题目，使用公式计算答案
        if (this.template.correct_answer_formula && this.previewData.parameters) {
          try {
            // 创建安全的计算函数
            const paramNames = Object.keys(this.previewData.parameters);
            const paramValues = Object.values(this.previewData.parameters);
            
            // 使用Function构造函数避免eval的安全问题
            const func = new Function(...paramNames, `return ${this.template.correct_answer_formula}`);
            const result = func(...paramValues);
            
            // 格式化结果
            this.previewData.answerPreview = typeof result === 'number' ? 
              result.toFixed(2) : String(result);
          } catch (error) {
            console.error('Formula calculation error:', error);
            this.previewData.answerPreview = '公式计算错误';
          }
        } else {
          this.previewData.answerPreview = '请输入计算公式';
        }
      } else {
        // 对于非随机题目，直接显示答案
        this.previewData.answerPreview = this.template.correct_answer || '请输入答案';
      }
    },
    
    // 刷新预览
    refreshPreview() {
      console.log('Refreshing preview...');
      this.updatePreview();
      this.$message.success('预览已刷新');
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
          
          // 验证参数名称是否有效
          const invalidParams = this.template.parameter_rules.filter(
            rule => !rule.name || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(rule.name)
          );
          if (invalidParams.length > 0) {
            this.$message.error('参数名称必须是有效的变量名（字母、数字、下划线，且以字母或下划线开头）');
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
        
        // 这里应该是实际的API调用
        // await this.$api.saveQuestionTemplate(formData);
        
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
        question_image: '',
        create_time: new Date()
      };
      this.previewData = {
        parameters: {},
        renderedContent: '',
        answerPreview: ''
      };
      this.options = [
        { value: 'A', label: '' },
        { value: 'B', label: '' }
      ];
      this.selectedOptions = [];
      this.blankAnswers = [''];
      
      // 重置编辑器内容
      if (this.editorRef) {
        this.editorRef.setHtml('');
      }
      
      this.$message.success('表单已重置');
    },
    
    // 参数设置方法
    addParameter() {
      this.template.parameter_rules.push({
        name: `param${this.template.parameter_rules.length + 1}`,
        min: 0,
        max: 10,
        step: 1
      });
      this.updatePreview();
    },
    
    removeParameter(index) {
      this.template.parameter_rules.splice(index, 1);
      this.updatePreview();
    },
    
    // 插入参数占位符
    insertParameter() {
      if (this.template.if_random && this.template.parameter_rules.length > 0) {
        // 如果有定义的参数，让用户选择
        const paramNames = this.template.parameter_rules.map(rule => rule.name).filter(name => name);
        if (paramNames.length > 0) {
          this.$prompt('请输入参数名', '插入参数', {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            inputValue: paramNames[0],
            inputValidator: (value) => {
              if (!value) return '参数名不能为空';
              return true;
            }
          }).then(({ value }) => {
            this.insertText(`{{${value}}}`);
          }).catch(() => {
            // 用户取消
          });
        } else {
          this.$message.warning('请先添加参数规则');
        }
      } else {
        // 直接插入参数模板
        this.insertText('{{参数名}}');
      }
    },
    
    insertText(text) {
      if (this.editorRef) {
        this.editorRef.insertText(text);
      } else {
        this.$message.warning('编辑器未初始化');
      }
    },
    
    // 图片上传方法
    beforeImageUpload(file) {
      const isJPG = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/gif';
      const isLt2M = file.size / 1024 / 1024 < 2;
      
      if (!isJPG) {
        this.$message.error('上传图片只能是 JPG/PNG/GIF 格式!');
      }
      if (!isLt2M) {
        this.$message.error('上传图片大小不能超过 2MB!');
      }
      return isJPG && isLt2M;
    },
    
    handleImageSuccess(response, file) {
      // 模拟上传成功，返回图片URL
      const imageUrl = response && response.url ? response.url : 
        URL.createObjectURL(file.raw);
      this.template.question_image = imageUrl;
      this.$message.success('图片上传成功');
    },
    
    handleImageError(error) {
      console.error('Image upload error:', error);
      this.$message.error('图片上传失败');
    },
    
    handleImageRemove() {
      this.template.question_image = '';
      this.$message.success('图片已移除');
    },
    
    // 答案设置方法
    addOption() {
      const nextChar = String.fromCharCode(65 + this.options.length);
      this.options.push({ value: nextChar, label: '' });
      this.updateAnswer();
    },
    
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
    
    addBlank() {
      this.blankAnswers.push('');
      this.updateAnswer();
    },
    
    removeBlank(index) {
      this.blankAnswers.splice(index, 1);
      this.updateAnswer();
    },
    
    updateAnswer() {
      let answerValue = '';
      
      if (!this.template.if_random) {
        switch (this.template.question_type) {
          case 1: // 单选题
            answerValue = this.selectedOptions[0] || '';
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
            answerValue = this.template.correct_answer;
        }
      }
      
      this.template.correct_answer = answerValue;
      this.updatePreview();
    }
  },
  
  // 组件销毁前销毁编辑器
  beforeDestroy() {
    if (this.editorRef) {
      this.editorRef.destroy();
      this.editorRef = null;
    }
  }
};
</script>

<style scoped>
@import '@wangeditor/editor/dist/css/style.css';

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

.preview-panel-content {
  display: flex;
  flex-direction: column;
  height: 100%;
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

/* 富文本编辑器样式 */
.rich-text-editor {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  transition: border-color 0.2s;
}

.rich-text-editor:hover {
  border-color: #c0c4cc;
}

.rich-text-editor:focus-within {
  border-color: #409EFF;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.editor-toolbar {
  padding: 8px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #dcdfe6;
  display: flex;
}

.editor-wrapper {
  border: none;
}

/* 图片上传样式 */
.image-upload-section {
  margin-top: 10px;
}

.image-uploader {
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  width: 300px;
  height: 200px;
  transition: border-color 0.3s;
}

.image-uploader:hover {
  border-color: #409EFF;
}

.uploaded-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.uploader-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #8c939d;
}

.uploader-placeholder i {
  font-size: 28px;
  margin-bottom: 10px;
}

.upload-text {
  font-size: 14px;
}

.image-actions {
  margin-top: 10px;
}

.image-tip {
  margin-top: 10px;
  font-size: 13px;
  color: #909399;
}

.image-tip p {
  margin: 3px 0;
}

/* 参数设置样式 */
.parameter-settings {
  margin-top: 25px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.parameter-settings .header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 0;
  border-bottom: none;
}

.parameter-settings .header h3 {
  margin: 0;
  font-size: 16px;
  color: #303133;
}

.usage-tip {
  margin-top: 20px;
  padding: 15px;
  background-color: #ecf5ff;
  border-radius: 6px;
  font-size: 13px;
  color: #606266;
  border-left: 4px solid #409EFF;
}

.usage-tip p {
  margin: 5px 0;
}

.usage-tip code {
  background-color: #f1f1f1;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  color: #e83e8c;
}

.empty-tip {
  margin: 20px 0;
  text-align: center;
}

.parameter-table >>> .el-table__cell {
  padding: 8px 0;
}

.parameter-table >>> .el-input__inner {
  height: 32px;
  line-height: 32px;
}

/* 答案设置样式 */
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

/* 预览面板样式 */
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

.preview-image {
  margin-bottom: 15px;
  text-align: center;
}

.preview-image img {
  max-width: 100%;
  max-height: 200px;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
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

/* LaTeX公式样式 */
.latex-formula {
  display: inline-block;
  padding: 2px 8px;
  background-color: #f8f9fa;
  border-radius: 4px;
  font-family: "Times New Roman", serif;
  font-style: italic;
  border: 1px solid #e1e4e8;
  margin: 0 2px;
}

/* 参数占位符样式 */
.param-placeholder {
  background-color: #fff2cc;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  color: #b38c00;
  border: 1px dashed #ffd966;
}

.param-error {
  background-color: #f8d7da;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

/* 响应式设计 */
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
  
  .image-uploader {
    width: 100%;
    height: 150px;
  }
}
</style>