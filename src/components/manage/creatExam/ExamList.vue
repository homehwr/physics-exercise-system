<!-- components/manage/creatExam/ExamList.vue -->
<template>
  <div class="exam-list-container">
    <!-- 搜索和操作栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="demo-form-inline">
        <el-form-item label="试卷标题">
          <el-input
            v-model="searchForm.title"
            placeholder="请输入试卷标题"
            clearable
            @clear="handleSearch"
            @keyup.enter.native="handleSearch"
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="searchForm.status"
            placeholder="请选择状态"
            clearable
            style="width: 120px"
          >
            <el-option label="草稿" :value="0"></el-option>
            <el-option label="已发布" :value="1"></el-option>
            <el-option label="已结束" :value="2"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" icon="el-icon-search">搜索</el-button>
          <el-button @click="handleReset" icon="el-icon-refresh">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 操作按钮 -->
    <div class="action-bar">
      <el-button
        type="primary"
        @click="$router.push('/manage/exam/create')"
        icon="el-icon-plus"
      >
        创建新试卷
      </el-button>
    </div>

    <!-- 试卷列表 -->
    <el-card>
      <el-table
        :data="examList"
        v-loading="loading"
        element-loading-text="加载中..."
        style="width: 100%"
      >
        <el-table-column prop="title" label="试卷标题" min-width="200">
          <template slot-scope="scope">
            <div class="exam-title">
              <span class="title-text">{{ scope.row.title }}</span>
              <el-tag
                size="mini"
                :type="getStatusType(scope.row.status)"
                effect="plain"
                class="status-tag"
              >
                {{ scope.row.status_display }}
              </el-tag>
            </div>
            <div class="exam-desc" v-if="scope.row.description">
              {{ scope.row.description }}
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="基本信息" width="180">
          <template slot-scope="scope">
            <div class="exam-meta">
              <div class="meta-item">
                <i class="el-icon-edit-outline"></i>
                题目: {{ scope.row.question_count }} 题
              </div>
              <div class="meta-item">
                <i class="el-icon-star-off"></i>
                总分: {{ scope.row.total_score }} 分
              </div>
              <div class="meta-item">
                <i class="el-icon-time"></i>
                时长: {{ scope.row.time_limit }} 分钟
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="时间信息" width="180">
          <template slot-scope="scope">
            <div class="time-info">
              <div v-if="scope.row.start_time" class="time-item">
                开始: {{ formatTime(scope.row.start_time) }}
              </div>
              <div v-if="scope.row.end_time" class="time-item">
                结束: {{ formatTime(scope.row.end_time) }}
              </div>
              <div class="time-item">
                创建: {{ formatTime(scope.row.created_at) }}
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="统计信息" width="150">
          <template slot-scope="scope">
            <div class="stats-info">
              <div class="stats-item">
                <i class="el-icon-s-custom"></i>
                考试次数: {{ scope.row.exam_count }}
              </div>
              <div class="stats-item">
                <i class="el-icon-s-data"></i>
                平均分: {{ scope.row.average_score }}
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200" fixed="right">
          <template slot-scope="scope">
            <el-button style="margin-right: 3px;"
              type="text"
              size="small"
              @click="handleEdit(scope.row)"
              :disabled="scope.row.status === 1"
            >
              编辑
            </el-button>
            
            <el-button style="margin-right: 3px;"
              type="text"
              size="small"
              @click="handleManageQuestions(scope.row)"
              :disabled="scope.row.status === 1"
            >
              题目
            </el-button>
            
            <el-button style="margin-right: 10px;"
              type="text"
              size="small"
              @click="handlePreview(scope.row)"
            >
              预览
            </el-button>
            
            <el-dropdown @command="handleCommand($event, scope.row)">
              <el-button type="text" size="small">
                更多<i class="el-icon-arrow-down el-icon--right"></i>
              </el-button>
              <el-dropdown-menu slot="dropdown">
                <el-dropdown-item command="publish" v-if="scope.row.status === 0">
                  <i class="el-icon-s-promotion"></i>发布
                </el-dropdown-item>
                <el-dropdown-item command="end" v-if="scope.row.status === 1">
                  <i class="el-icon-switch-button"></i>结束
                </el-dropdown-item>
                <el-dropdown-item command="delete" v-if="scope.row.status === 0">
                  <i class="el-icon-delete"></i>删除
                </el-dropdown-item>
                <el-dropdown-item command="copy">
                  <i class="el-icon-document-copy"></i>复制
                </el-dropdown-item>
              </el-dropdown-menu>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>

      <!-- 复制试卷对话框 -->
      <el-dialog
        title="复制试卷"
        :visible.sync="copyDialogVisible"
        width="500px"
        :before-close="handleCopyDialogClose"
      >
        <el-form label-width="100px">
          <el-form-item label="原试卷标题">
            <el-input
              :value="copyingExam ? copyingExam.title : ''"
              disabled
              size="small"
            />
          </el-form-item>
          <el-form-item label="新试卷标题" required>
            <el-input
              v-model="newExamTitle"
              placeholder="请输入新试卷标题"
              size="small"
              @keyup.enter.native="confirmCopy"
            />
            <div style="font-size: 12px; color: #999; margin-top: 5px;">
              建议在标题后添加"(副本)"或日期以区分
            </div>
          </el-form-item>
          <el-form-item>
            <el-checkbox v-model="copyQuestions" label="复制所有题目" />
            <el-checkbox v-model="resetStatus" label="重置为草稿状态" style="margin-left: 20px;" />
          </el-form-item>
        </el-form>
        <span slot="footer" class="dialog-footer">
          <el-button @click="copyDialogVisible = false" size="small">取 消</el-button>
          <el-button
            type="primary"
            @click="confirmCopy"
            size="small"
            :loading="copyLoading"
            :disabled="!newExamTitle.trim()"
          >
            确 定
          </el-button>
        </span>
      </el-dialog>
      
      <!-- 分页 -->
      <el-pagination
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        :current-page="pagination.current"
        :page-sizes="[10, 20, 50, 100]"
        :page-size="pagination.size"
        layout="total, sizes, prev, pager, next, jumper"
        :total="pagination.total"
        class="pagination"
      />
    </el-card>
  </div>
</template>

<script>
import { getExamList, deleteExamPaper, publishExam, endExam, copyExam } from '@/api/exam';
import { formatShortDate } from '@/utils/date';

export default {
  name: 'ExamList',
  data() {
    return {
      loading: false,
      searchForm: {
        title: '',
        status: null
      },
      examList: [],
      pagination: {
        current: 1,
        size: 10,
        total: 0
      },
      // 复制相关
      copyDialogVisible: false,
      newExamTitle: '',
      copyingExam: null,
      copyLoading: false,
      copyQuestions: true,
      resetStatus: true
    }
  },
  created() {
    this.loadExamList()
  },
  methods: {
    // 加载试卷列表
    async loadExamList() {
      this.loading = true
      try {
        const params = {
          page: this.pagination.current,
          size: this.pagination.size,
          ...this.searchForm
        }
        
        const response = await getExamList(params)
        console.log(response.data);
        if (response.success) {
          this.examList = response.data.list || []
          this.pagination.total = response.data.total || 0
        } else {
          this.$message.error(response.message || '加载失败')
        }
      } catch (error) {
        console.error('加载试卷列表失败:', error)
        this.$message.error('加载试卷列表失败')
      } finally {
        this.loading = false
      }
    },
    
    // 搜索
    handleSearch() {
      this.pagination.current = 1
      this.loadExamList()
    },
    
    // 重置
    handleReset() {
      this.searchForm = {
        title: '',
        status: null
      }
      this.pagination.current = 1
      this.loadExamList()
    },
    
    // 编辑试卷
    handleEdit(exam) {
      this.$router.push({
        name: 'EditExamPaper',
        params: { examId: exam.exam_id }
      })
    },
    
    // 管理题目
    handleManageQuestions(exam) {
      this.$router.push({
        name: 'ManageExamQuestions',
        params: { examId: exam.exam_id }
      })
    },
    
    // 预览
    handlePreview(exam) {
      this.$router.push(`/exam/preview/${exam.exam_id}`)
    },
    
    // 更多操作
    handleCommand(command, exam) {
      switch (command) {
        case 'publish':
          this.handlePublish(exam)
          break
        case 'end':
          this.handleEndExam(exam)
          break
        case 'delete':
          this.handleDelete(exam)
          break
        case 'copy':
          this.handleCopy(exam)
          break
      }
    },
    
    // 发布试卷
    async handlePublish(exam) {
      try {
        this.$confirm('确定要发布试卷吗？发布后不可修改题目。', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(async () => {
          const response = await publishExam(exam.exam_id)
          if (response.success) {
            this.$message.success('试卷发布成功')
            this.loadExamList()
          } else {
            this.$message.error(response.message || '发布失败')
          }
        })
      } catch (error) {
        console.error('发布失败:', error)
        this.$message.error('发布失败')
      }
    },
    
    // 结束试卷
    async handleEndExam(exam) {
      try {
        this.$confirm('确定要结束试卷吗？结束后学生将无法继续考试。', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(async () => {
          const response = await endExam(exam.exam_id)
          if (response.success) {
            this.$message.success('试卷已结束')
            this.loadExamList()
          } else {
            this.$message.error(response.message || '操作失败')
          }
        })
      } catch (error) {
        console.error('结束试卷失败:', error)
        this.$message.error('结束试卷失败')
      }
    },
    
    // 删除试卷
    async handleDelete(exam) {
      try {
        this.$confirm('确定要删除试卷吗？此操作不可恢复。', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'error'
        }).then(async () => {
          const response = await deleteExamPaper(exam.exam_id)
          if (response.success) {
            this.$message.success('试卷删除成功')
            this.loadExamList()
          } else {
            this.$message.error(response.message || '删除失败')
          }
        })
      } catch (error) {
        console.error('删除试卷失败:', error)
        this.$message.error('删除试卷失败')
      }
    },
    
    // 复制试卷 - 弹出对话框
    handleCopy(exam) {
      this.copyingExam = exam
      this.newExamTitle = `${exam.title} (副本)`
      this.copyDialogVisible = true
    },
    
    // 确认复制
    async confirmCopy() {
      if (!this.newExamTitle.trim()) {
        this.$message.warning('请输入新试卷标题')
        return
      }
      
      try {
        this.copyLoading = true
        
        // 获取当前用户信息，这里假设从store或localStorage获取
        const currentUser = this.$store.state.User.username
        
        const response = await copyExam({
          exam_id: this.copyingExam.exam_id,
          new_title: this.newExamTitle.trim(),
          username: currentUser,
          copy_questions: this.copyQuestions,
          reset_status: this.resetStatus
        })
        console.log(response)
        
        if (response.data.success) {
          this.$message.success({
            message: `试卷复制成功！新试卷ID: ${response.data.new_exam_id}`,
            duration: 3000
          })
          this.loadExamList()
          this.copyDialogVisible = false
          this.resetCopyDialog()
        } else {
          this.$message.error(response.message || '复制失败')
        }
      } catch (error) {
        console.error('复制试卷失败:', error)
        this.$message.error('复制失败，请稍后重试')
      } finally {
        this.copyLoading = false
      }
    },
    
    // 关闭复制对话框
    handleCopyDialogClose(done) {
      if (this.copyLoading) {
        this.$message.info('复制操作正在进行中，请稍候...')
        return
      }
      this.resetCopyDialog()
      done()
    },
    
    // 重置复制对话框
    resetCopyDialog() {
      this.newExamTitle = ''
      this.copyingExam = null
      this.copyLoading = false
      this.copyQuestions = true
      this.resetStatus = true
    },
    
    // 分页
    handleSizeChange(size) {
      this.pagination.size = size
      this.loadExamList()
    },
    
    handleCurrentChange(current) {
      this.pagination.current = current
      this.loadExamList()
    },
    
    // 工具函数
    getStatusType(status) {
      const typeMap = {
        0: 'info',  // 草稿
        1: 'success', // 已发布
        2: 'warning'  // 已结束
      }
      return typeMap[status] || ''
    },
    
    formatTime(time) {
      return formatShortDate(time)
    }
  }
}
</script>

<style lang="scss" scoped>
.exam-list-container {
  .search-card {
    margin-bottom: 20px;
    
    ::v-deep .el-form-item {
      margin-bottom: 0;
    }
  }
  
  .action-bar {
    margin-bottom: 20px;
  }
  
  .exam-title {
    display: flex;
    align-items: center;
    
    .title-text {
      font-weight: 500;
      margin-right: 10px;
    }
    
    .status-tag {
      font-size: 10px;
      padding: 0 5px;
      height: 18px;
      line-height: 18px;
    }
  }
  
  .exam-desc {
    font-size: 12px;
    color: #909399;
    margin-top: 5px;
    line-height: 1.4;
  }
  
  .exam-meta, .time-info, .stats-info {
    font-size: 12px;
    line-height: 1.8;
    
    .meta-item, .time-item, .stats-item {
      display: flex;
      align-items: center;
      
      i {
        margin-right: 5px;
        color: #909399;
      }
    }
  }
  
  .pagination {
    margin-top: 20px;
    text-align: right;
  }
}
</style>