<template>
  <div class="create-exam-container">
    <el-card class="exam-form-card">
      <div slot="header" class="clearfix">
        <h2>{{ isEdit ? '编辑试卷' : '创建新试卷' }}</h2>
        <el-steps :active="step" align-center class="exam-steps">
          <el-step title="基本信息" description="填写试卷基础信息"></el-step>
          <el-step title="题目管理" description="添加和管理题目"></el-step>
          <el-step title="完成创建" description="发布或保存试卷"></el-step>
        </el-steps>
      </div>

      <el-form 
        ref="examForm" 
        :model="examForm" 
        :rules="examRules" 
        label-width="120px" 
        label-position="left"
        class="exam-form"
      >
        <!-- 基本信息 -->
        <div class="form-section">
          <h3 class="section-title">基本信息</h3>
          <el-form-item label="试卷标题" prop="title">
            <el-input 
              v-model="examForm.title" 
              placeholder="请输入试卷标题，如：高一物理第一次月考" 
              maxlength="200"
              show-word-limit
            />
          </el-form-item>

          <el-form-item label="试卷描述" prop="description">
            <el-input
              v-model="examForm.description"
              type="textarea"
              :rows="4"
              placeholder="请输入试卷描述，如：考查力学基础知识，包括牛顿定律、运动学等"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="考试时长" prop="time_limit">
                <el-input-number
                  v-model="examForm.time_limit"
                  :min="0"
                  :step="5"
                  style="width: 100%"
                >
                  <template slot="append">分钟</template>
                </el-input-number>
                <span class="form-tip">（单位：分钟） 0表示不限时</span>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="预计总分" prop="total_score">
                <el-input-number
                  v-model="examForm.total_score"
                  :min="0"
                  :step="5"
                  :disabled="true"
                  style="width: 100%"
                />
                <span class="form-tip">系统自动计算</span>
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 考试时间 -->
        <div class="form-section">
          <h3 class="section-title">考试时间设置</h3>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="开始时间" prop="start_time">
                <el-date-picker
                  v-model="examForm.start_time"
                  type="datetime"
                  placeholder="选择开始时间"
                  format="yyyy-MM-dd HH:mm"
                  value-format="yyyy-MM-dd HH:mm:ss"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="结束时间" prop="end_time">
                <el-date-picker
                  v-model="examForm.end_time"
                  type="datetime"
                  placeholder="选择结束时间"
                  format="yyyy-MM-dd HH:mm"
                  value-format="yyyy-MM-dd HH:mm:ss"
                  style="width: 100%"
                />
                <span class="form-tip">不限时的考试会在到达结束时间后强制学生交卷</span>
              </el-form-item>
            </el-col>
          </el-row>
          <div v-if="examForm.start_time && examForm.end_time" class="time-tip">
            <i class="el-icon-time"></i>
            考试时长：{{ calculateDuration }}分钟
          </div>
        </div>

        <!-- 试卷设置 -->
        <div class="form-section">
          <h3 class="section-title">试卷设置</h3>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="状态" prop="status">
                <el-select v-model="examForm.status" placeholder="请选择状态" style="width: 100%">
                  <el-option label="草稿" :value="0"></el-option>
                  <el-option label="已发布" :value="1"></el-option>
                  <el-option label="已结束" :value="2"></el-option>
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="考试模式" prop="exam_mode">
                <el-select v-model="examForm.exam_mode" placeholder="请选择模式" style="width: 100%">
                  <el-option label="普通考试(不支持发布后修改时间)" :value="1"></el-option>
                  <el-option label="课堂实时答题(功能开发中...)" :value="2"></el-option>
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="其他设置">
            <el-checkbox-group v-model="examForm.settings">
              <el-checkbox label="is_random_order">题目随机排序</el-checkbox>
              <el-checkbox label="is_answer_visible">允许查看答案</el-checkbox>
              <el-checkbox label="is_score_visible">允许查看分数</el-checkbox>
              <el-checkbox label="allow_multiple_attempts">允许多次答题</el-checkbox>
            </el-checkbox-group>
          </el-form-item>
        </div>

        <!-- 操作按钮 -->
        <div class="form-actions">
          <el-button @click="handleCancel">取消</el-button>
          <el-button type="primary" @click="handleSaveDraft" :loading="saving">
            保存草稿
          </el-button>
          <el-button 
            type="success" 
            @click="handleSaveAndManage" 
            :loading="saving"
            :disabled="!examForm.title"
          >
            保存并管理题目
          </el-button>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import { saveExam, updateExam, getExamDetail } from '@/api/exam'

export default {
  name: 'CreateExamPaper',
  props: {
    examId: {
      type: [String, Number],
      default: null
    }
  },
  data() {
    // 验证开始时间早于结束时间
    const validateTime = (rule, value, callback) => {
      if (!this.examForm.start_time || !this.examForm.end_time) {
        callback()
        return
      }
      
      const startTime = new Date(this.examForm.start_time)
      const endTime = new Date(this.examForm.end_time)
      
      if (startTime >= endTime) {
        callback(new Error('开始时间必须早于结束时间'))
      } else {
        callback()
      }
    }

    return {
      step: 1,
      saving: false,
      isEdit: false,
      examForm: {
        title: '',
        description: '',
        time_limit: 120,
        total_score: 0,
        start_time: '',
        end_time: '',
        status: 0,
        exam_mode: 1,
        settings: ['is_random_order', 'is_answer_visible', 'is_score_visible', 'allow_multiple_attempts'],
      },
      examRules: {
        title: [
          { required: true, message: '请输入试卷标题', trigger: 'blur' },
          { min: 3, max: 200, message: '长度在 3 到 200 个字符', trigger: 'blur' }
        ],
        time_limit: [
          { type: 'number', min: 0, message: '时长不能为负数', trigger: 'blur' }
        ],
        end_time: [
          { validator: validateTime, trigger: 'change' }
        ]
      }
    }
  },
  computed: {
    calculateDuration() {
      if (!this.examForm.start_time || !this.examForm.end_time) {
        return 0
      }
      
      const start = new Date(this.examForm.start_time)
      const end = new Date(this.examForm.end_time)
      const diff = end.getTime() - start.getTime()
      
      return Math.round(diff / (1000 * 60))
    },
    // 获取当前用户信息
    currentUser() {
      return this.$store.state.User || {}
    }
  },
  created() {
    if (this.examId) {
      this.isEdit = true
      this.loadExamData()
    }
  },
  methods: {
    // 加载试卷数据
    async loadExamData() {
      try {
        const response = await getExamDetail(this.examId);
        console.log(response);
        if (response.data.success || response.success) {
          const exam = response.data.data || response.data
          
          this.examForm = {
            title: exam.title,
            description: exam.description || '',
            time_limit: exam.time_limit,
            total_score: exam.total_score,
            start_time: exam.start_time,
            end_time: exam.end_time,
            status: exam.status,
            exam_mode: exam.exam_mode,
            settings: []
          }
          
          // 设置checkbox
          if (exam.is_random_order) this.examForm.settings.push('is_random_order')
          if (exam.is_answer_visible) this.examForm.settings.push('is_answer_visible')
          if (exam.is_score_visible) this.examForm.settings.push('is_score_visible')
          if (exam.allow_multiple_attempts) this.examForm.settings.push('allow_multiple_attempts')
        } else {
          this.$message.error("数据加载失败！")
        }
      } catch (error) {
        console.error('加载试卷数据失败:', error)
        this.$message.error('加载试卷数据失败')
      }
    },
    
    // 处理表单数据
    processFormData() {
      const formData = {
        ...this.examForm
      }
      
      // 处理settings
      formData.is_random_order = this.examForm.settings.includes('is_random_order')
      formData.is_answer_visible = this.examForm.settings.includes('is_answer_visible')
      formData.is_score_visible = this.examForm.settings.includes('is_score_visible')
      formData.allow_multiple_attempts = this.examForm.settings.includes('allow_multiple_attempts')

      // 添加用户信息
      if (this.currentUser && this.currentUser.username) {
        formData.username = this.currentUser.username
      } else {
        // 如果 store 中没有用户信息，提示错误
        this.$message.error('用户信息未找到，请重新登录')
        throw new Error('用户信息未找到')
      }

      // 删除settings字段
      delete formData.settings
      
      return formData
    },
    
    // 保存草稿
    async handleSaveDraft() {
        try {
            await this.$refs.examForm.validate()
            this.saving = true
            
            const formData = this.processFormData()
            formData.status = 0 // 确保是草稿状态
            
            console.log('========== 调试开始 ==========')
            console.log('1. 处理后的表单数据:')
            console.log(JSON.stringify(formData, null, 2))
            
            console.log('2. 调用 saveExam 函数')
            
            let response
            if (this.isEdit) {
                console.log('3. 调用 updateExam')
                response = await updateExam(this.examId, formData)
            } else {
                console.log('4. 调用 saveExam')
                response = await saveExam(formData)
            }
            
            console.log('5. 响应结果:', response)
        
            if (response.success || response.data.success) {
                this.$message.success('保存成功')
                const examId = response.data?.exam_id || this.examId
                this.$emit('saved', examId)
            } else {
                this.$message.error(response.message || '保存失败')
            }
        } catch (error) {
            console.error('========== 错误详情 ==========')
            console.error('错误对象:', error)
            console.error('错误响应:', error.response)
            console.error('错误配置:', error.config)
            
            // 特别检查请求的URL和方法
            if (error.config) {
            console.error('请求URL:', error.config.url)
            console.error('请求方法:', error.config.method)
            console.error('请求数据:', error.config.data)
            console.error('请求头:', error.config.headers)
            }
            
            this.$message.error('保存失败: ' + (error.message || '未知错误'))
        } finally {
            this.saving = false
        }
    },
    
    // 保存并跳转到题目管理
    async handleSaveAndManage() {
      await this.$refs.examForm.validate()
      this.saving = true
      
      try {
        const formData = this.processFormData()
        
        let response
        let examId = this.examId
        
        if (this.isEdit) {
          response = await updateExam(examId, formData)
        } else {
          response = await saveExam(formData)
          examId = response.data?.exam_id
        }
        
        if (response.success || response.data.success) {
          this.$message.success('保存成功')
          // 跳转到题目管理页面
          this.$router.push({
            name: 'ManageExamQuestions',
            params: { examId }
          })
        } else {
          this.$message.error(response.message || '保存失败')
        }
      } catch (error) {
        console.error('保存失败:', error)
        this.$message.error('保存失败')
      } finally {
        this.saving = false
      }
    },
    
    // 取消
    handleCancel() {
      this.$confirm('确定要取消吗？未保存的内容将会丢失。', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$router.go(-1)
      }).catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.create-exam-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  
  .exam-form-card {
    border-radius: 8px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    
    ::v-deep .el-card__header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 8px 8px 0 0;
      
      h2 {
        color: white;
        margin: 0 0 20px 0;
        text-align: center;
      }
    }
  }
  
  .exam-steps {
    background: rgba(255, 255, 255, 0.9);
    padding: 20px;
    border-radius: 8px;
    margin: 0 20px;
  }
  
  .exam-form {
    padding: 20px 40px;
  }
  
  .form-section {
    margin-bottom: 30px;
    padding: 20px;
    background: #f8f9fa;
    border-radius: 8px;
    border-left: 4px solid #409EFF;
    
    .section-title {
      margin: 0 0 20px 0;
      color: #333;
      font-size: 18px;
      font-weight: 600;
    }
  }
  
  .form-tip {
    font-size: 12px;
    color: #909399;
    margin-left: 10px;
  }
  
  .time-tip {
    margin-top: 10px;
    padding: 8px 12px;
    background: #e8f4ff;
    border-radius: 4px;
    color: #409EFF;
    
    i {
      margin-right: 5px;
    }
  }
  
  .form-actions {
    text-align: center;
    margin-top: 40px;
    padding-top: 20px;
    border-top: 1px solid #e4e7ed;
    
    .el-button {
      min-width: 120px;
      margin: 0 10px;
    }
  }
  
  @media (max-width: 768px) {
    .exam-form {
      padding: 20px;
    }
    
    .form-actions {
      .el-button {
        width: 100%;
        margin: 10px 0;
      }
    }
  }
}
</style>