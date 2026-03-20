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
        <el-form-item label="创建者">
          <el-input
            v-model="searchForm.username"
            placeholder="请输入姓名"
            clearable
            @clear="handleSearch"
            @keyup.enter.native="handleSearch"
            style="width: 150px"
          />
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
        
        <el-table-column label="操作" width="280" fixed="right">
          <template slot-scope="scope">
            <el-button
              type="text"
              size="small"
              @click="handleEdit(scope.row)"
              :disabled="scope.row.status === 1"
            >
              编辑
            </el-button>
            
            <el-button
              type="text"
              size="small"
              @click="handleManageQuestions(scope.row)"
              :disabled="scope.row.status === 1"
            >
              题目
            </el-button>
            
            <el-button
              type="text"
              size="small"
              @click="handlePreview(scope.row)"
            >
              预览
            </el-button>

            <!-- 生成二维码按钮（仅对已发布试卷显示） -->
            <el-button
              v-if="scope.row.status === 1"
              type="text"
              size="small"
              @click="generateQRCode(scope.row)"
              style="color: #67C23A;"
            >
              <i class="el-icon-camera-solid" style="margin-right: 3px;"></i>
              二维码
            </el-button>
            &nbsp;
            
            <el-dropdown @command="handleCommand($event, scope.row)">
              <el-button type="text" size="small">
                更多<i class="el-icon-arrow-down el-icon--right"></i>
              </el-button>
              <el-dropdown-menu slot="dropdown">
                <el-dropdown-item command="publish" v-if="scope.row.status === 0">
                  <i class="el-icon-s-promotion"></i>发布
                </el-dropdown-item>
                <el-dropdown-item command="analysis" v-if="scope.row.status != 0">
                  <i class="el-icon-data-analysis"></i>查看作答结果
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

      <!-- 二维码生成对话框 -->
      <el-dialog
        title="试卷二维码"
        :visible.sync="qrcodeDialogVisible"
        width="500px"
        :close-on-click-modal="false"
        custom-class="qrcode-dialog"
      >
        <div v-if="currentExam" class="qrcode-content">
          <!-- 试卷信息 -->
          <div class="exam-info">
            <h3 class="exam-title">{{ currentExam.title }}</h3>
            <div class="exam-details">
              <div class="detail-item">
                <i class="el-icon-document"></i>
                <span>试卷ID: {{ currentExam.exam_id }}</span>
              </div>
              <div class="detail-item">
                <i class="el-icon-time"></i>
                <span>时长: {{ currentExam.time_limit }}分钟</span>
              </div>
              <div class="detail-item">
                <i class="el-icon-edit-outline"></i>
                <span>题目数: {{ currentExam.question_count }}题</span>
              </div>
              <div class="detail-item">
                <i class="el-icon-star-off"></i>
                <span>总分: {{ currentExam.total_score }}分</span>
              </div>
            </div>
          </div>

          <!-- 二维码显示区域 -->
          <div class="qrcode-section">
            <div class="qrcode-container" ref="qrcodeContainer">
              <!-- 二维码背景 -->
              <div class="qrcode-bg">
                <!-- 二维码图片 -->
                <div v-if="qrcodeDataUrl" class="qrcode-image">
                  <img :src="qrcodeDataUrl" alt="试卷二维码" />
                </div>
                
                <!-- 下载区域 -->
                <div v-if="qrcodeDataUrl" class="qrcode-overlay">
                  <div class="exam-info-overlay">
                    <div class="overlay-title">扫码答题</div>
                    <div class="overlay-subtitle">{{ currentExam.title }}</div>
                  </div>
                  <div class="qrcode-url">
                    <el-input
                      v-model="examUrl"
                      readonly
                      size="small"
                      class="url-input"
                    >
                      <template slot="append">
                        <el-button
                          size="small"
                          @click="copyUrl"
                          icon="el-icon-document-copy"
                        ></el-button>
                      </template>
                    </el-input>
                  </div>
                </div>
              </div>
            </div>

            <!-- 使用说明 -->
            <div class="instructions">
              <h4><i class="el-icon-info"></i> 使用说明</h4>
              <ul>
                <li>将此二维码投影到大屏幕，让学生扫码进入考试</li>
                <li>学生扫码后可直接进入答题页面</li>
                <li>二维码包含试卷链接，可直接分享</li>
                <li>支持保存二维码到本地，方便打印分发</li>
              </ul>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="action-buttons">
            <el-button
              type="primary"
              @click="downloadQRCode"
              icon="el-icon-download"
              :loading="downloading"
            >
              下载二维码
            </el-button>
            <el-button
              @click="printQRCode"
              icon="el-icon-printer"
            >
              打印
            </el-button>
            <el-button
              @click="copyUrl"
              icon="el-icon-document-copy"
            >
              复制链接
            </el-button>
            <el-button
              @click="shareQRCode"
              icon="el-icon-share"
            >
              分享
            </el-button>
          </div>

          <!-- 提示信息 -->
          <div class="tips">
            <p><i class="el-icon-warning"></i> 提示：二维码有效期与试卷状态相关，试卷结束后二维码将失效</p>
          </div>
        </div>
        <span slot="footer" class="dialog-footer">
          <el-button @click="qrcodeDialogVisible = false">关闭</el-button>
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
import QRCode from 'qrcode';
import html2canvas from 'html2canvas';

export default {
  name: 'ExamList',
  data() {
    return {
      loading: false,
      searchForm: {
        title: '',
        status: null,
        username: null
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
      resetStatus: true,
      // 二维码相关
      qrcodeDialogVisible: false,
      currentExam: null,
      qrcodeDataUrl: '',
      examUrl: '',
      downloading: false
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
    
    // 生成二维码
    async generateQRCode(exam) {
      try {
        this.currentExam = exam;
        
        // 构建试卷链接
        // http://localhost:8080/exam-start?exam_id=12
        const baseUrl = window.location.origin;
        this.examUrl = `${baseUrl}/exam-start?exam_id=${exam.exam_id}`;
        
        // 生成二维码
        this.qrcodeDataUrl = await QRCode.toDataURL(this.examUrl, {
          width: 300,
          margin: 2,
          color: {
            dark: '#303133', // 深色点颜色
            light: '#FFFFFF' // 背景色
          }
        });
        
        this.qrcodeDialogVisible = true;
        
        this.$message.success('二维码生成成功');
      } catch (error) {
        console.error('生成二维码失败:', error);
        this.$message.error('生成二维码失败');
      }
    },
    
    // 下载二维码
    async downloadQRCode() {
      try {
        this.downloading = true;
        
        // 获取二维码容器
        const container = this.$refs.qrcodeContainer;
        
        if (!container) {
          throw new Error('二维码容器不存在');
        }
        
        // 使用html2canvas将二维码容器转换为图片
        const canvas = await html2canvas(container, {
          backgroundColor: '#ffffff',
          scale: 2, // 提高图片质量
          useCORS: true
        });
        
        // 创建下载链接
        const link = document.createElement('a');
        const timestamp = new Date().getTime();
        const filename = `exam_qrcode_${this.currentExam.exam_id}_${timestamp}.png`;
        
        link.href = canvas.toDataURL('image/png');
        link.download = filename;
        link.click();
        
        this.$message.success('二维码下载成功');
      } catch (error) {
        console.error('下载二维码失败:', error);
        this.$message.error('下载二维码失败');
      } finally {
        this.downloading = false;
      }
    },
    
    // 打印二维码
    printQRCode() {
      const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>试卷二维码 - ${this.currentExam.title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .print-container { text-align: center; }
            .exam-info { margin-bottom: 20px; }
            .exam-title { font-size: 18px; font-weight: bold; margin-bottom: 10px; }
            .qrcode-image { margin: 20px 0; }
            .qrcode-image img { width: 300px; height: 300px; }
            .exam-url { font-size: 12px; color: #666; margin-top: 10px; }
            .instructions { font-size: 12px; text-align: left; margin-top: 20px; }
            .instructions h4 { margin-bottom: 10px; }
            .instructions ul { margin: 0; padding-left: 20px; }
            .instructions li { margin-bottom: 5px; }
          </style>
        </head>
        <body>
          <div class="print-container">
            <div class="exam-info">
              <h2>${this.currentExam.title}</h2>
              <p>试卷ID: ${this.currentExam.exam_id} | 时长: ${this.currentExam.time_limit}分钟</p>
            </div>
            <div class="qrcode-image">
              <img src="${this.qrcodeDataUrl}" alt="试卷二维码" />
            </div>
            <div class="exam-url">
              <p>考试链接: ${this.examUrl}</p>
              <p>使用说明: 学生扫码后可直接进入考试</p>
            </div>
            <div class="instructions">
              <h4>使用说明:</h4>
              <ul>
                <li>将此二维码展示给学生，使用手机扫码进入考试</li>
                <li>确保手机网络连接正常</li>
                <li>扫码后请仔细阅读考试说明</li>
                <li>考试过程中请勿退出页面</li>
              </ul>
            </div>
          </div>
        </body>
        </html>
      `;
      
      const printWindow = window.open('', '_blank');
      printWindow.document.open();
      printWindow.document.write(printContent);
      printWindow.document.close();
      
      // 等待图片加载完成后打印
      printWindow.onload = function() {
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      };
    },
    
    // 复制链接
    copyUrl() {
      const textarea = document.createElement('textarea');
      textarea.value = this.examUrl;
      document.body.appendChild(textarea);
      textarea.select();
      
      try {
        const successful = document.execCommand('copy');
        if (successful) {
          this.$message.success('链接已复制到剪贴板');
        } else {
          throw new Error('复制失败');
        }
      } catch (err) {
        console.error('复制失败:', err);
        this.$message.error('复制失败');
      } finally {
        document.body.removeChild(textarea);
      }
    },
    
    // 分享二维码
    shareQRCode() {
      if (navigator.share) {
        navigator.share({
          title: this.currentExam.title,
          text: `扫码参加考试: ${this.currentExam.title}`,
          url: this.examUrl
        })
        .then(() => this.$message.success('分享成功'))
        .catch(err => {
          console.error('分享失败:', err);
          this.$message.warning('分享被取消');
        });
      } else {
        this.$message.warning('当前浏览器不支持分享功能');
      }
    },
    
    // 更多操作
    handleCommand(command, exam) {
      switch (command) {
        case 'publish':
          this.handlePublish(exam)
          break
        case 'analysis':
          this.analysis(exam)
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

    analysis(exam){
      this.$router.push(`/manage/exam-detail?examId=${exam.exam_id}`)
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

  // 二维码对话框样式
  .qrcode-content {
    .exam-info {
      text-align: center;
      margin-bottom: 20px;
      
      .exam-title {
        font-size: 18px;
        font-weight: bold;
        color: #303133;
        margin-bottom: 15px;
      }
      
      .exam-details {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 15px;
        
        .detail-item {
          display: flex;
          align-items: center;
          font-size: 12px;
          color: #606266;
          background: #f5f7fa;
          padding: 6px 12px;
          border-radius: 4px;
          
          i {
            margin-right: 5px;
            color: #409EFF;
          }
        }
      }
    }
    
    .qrcode-section {
      margin: 20px 0;
      
      .qrcode-container {
        .qrcode-bg {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 12px;
          padding: 30px;
          position: relative;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
          
          &::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(10px);
          }
          
          .qrcode-image {
            position: relative;
            z-index: 1;
            margin: 0 auto;
            width: 300px;
            height: 300px;
            background: white;
            border-radius: 8px;
            padding: 20px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            
            img {
              width: 100%;
              height: 100%;
              object-fit: contain;
            }
          }
          
          .qrcode-overlay {
            position: relative;
            z-index: 1;
            margin-top: 20px;
            
            .exam-info-overlay {
              text-align: center;
              color: white;
              margin-bottom: 15px;
              
              .overlay-title {
                font-size: 20px;
                font-weight: bold;
                margin-bottom: 5px;
              }
              
              .overlay-subtitle {
                font-size: 14px;
                opacity: 0.9;
              }
            }
            
            .qrcode-url {
              .url-input {
                ::v-deep .el-input-group__append {
                  background: #409EFF;
                  border-color: #409EFF;
                  color: white;
                  
                  .el-button {
                    color: white;
                    
                    &:hover {
                      background: rgba(255, 255, 255, 0.1);
                    }
                  }
                }
              }
            }
          }
        }
      }
      
      .instructions {
        margin-top: 20px;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 8px;
        border-left: 4px solid #409EFF;
        
        h4 {
          margin: 0 0 10px 0;
          color: #303133;
          display: flex;
          align-items: center;
          
          i {
            margin-right: 8px;
            color: #409EFF;
          }
        }
        
        ul {
          margin: 0;
          padding-left: 20px;
          
          li {
            margin-bottom: 8px;
            font-size: 12px;
            color: #606266;
            line-height: 1.1;
          }
        }
      }
    }
    
    .action-buttons {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin: 20px 0;
      flex-wrap: wrap;
    }
    
    .tips {
      padding: 10px 15px;
      background: #fff6e6;
      border-radius: 6px;
      border-left: 4px solid #e6a23c;
      font-size: 12px;
      color: #e6a23c;
      
      p {
        margin: 0;
        display: flex;
        align-items: center;
        
        i {
          margin-right: 8px;
        }
      }
    }
  }
}

// 对话框自定义样式
::v-deep .qrcode-dialog {
  .el-dialog {
    border-radius: 12px;
    overflow: hidden;
    
    .el-dialog__header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
      
      .el-dialog__title {
        color: white;
        font-weight: bold;
      }
      
      .el-dialog__headerbtn {
        .el-dialog__close {
          color: white;
          
          &:hover {
            color: rgba(255, 255, 255, 0.8);
          }
        }
      }
    }
    
    .el-dialog__body {
      padding: 30px;
    }
    
    .el-dialog__footer {
      padding: 20px;
      border-top: 1px solid #ebeef5;
    }
  }
}
</style>