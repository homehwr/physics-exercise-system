<template>
  <div class="exam-analysis-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <el-page-header
        @back="goBack"
        :content="examInfo?.title || '试卷分析'"
      >
      </el-page-header>
      <div class="header-actions">
        <el-button
          type="primary"
          icon="el-icon-refresh"
          @click="refreshAllData"
          :loading="refreshing"
        >
          刷新数据
        </el-button>
        <el-tooltip
          content="导出当前已交卷学生的成绩单，考试未结束也可以导出"
          placement="bottom"
        >
          <el-button
            type="primary"
            icon="el-icon-download"
            @click="exportScores"
            :loading="exporting"
          >
            导出成绩单
          </el-button>
        </el-tooltip>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading.basicInfo" class="loading-container">
      <el-skeleton :rows="5" animated />
    </div>

    <!-- 试卷基本信息卡片 -->
    <div v-if="!loading.basicInfo" class="exam-basic-info">
      <el-card class="basic-info-card">
        <div slot="header" class="card-header">
          <h3>试卷基本信息</h3>
          <el-tag :type="getStatusTagType(examInfo?.status)">
            {{ examInfo?.status_display }}
          </el-tag>
        </div>
        
        <div class="info-content">
          <div class="left-section">
            <div class="info-item">
              <label>试卷标题：</label>
              <span class="value">{{ examInfo?.title }}</span>
            </div>
            <div class="info-item">
              <label>试卷描述：</label>
              <span class="value">{{ examInfo?.description || '无描述' }}</span>
            </div>
            <div class="info-item">
              <label>创建人：</label>
              <span class="value">{{ examInfo?.creator?.name }}</span>
            </div>
            <div class="info-item">
              <label>总分：</label>
              <span class="value">{{ examInfo?.total_score }} 分</span>
            </div>
            <div class="info-item">
              <label>题数：</label>
              <span class="value">{{ examInfo?.question_count }} 题</span>
            </div>
          </div>
          
          <div class="right-section">
            <div class="info-item">
              <label>考试时长：</label>
              <span class="value">{{ examInfo?.time_limit }} 分钟</span>
            </div>
            <div class="info-item">
              <label>开始时间：</label>
              <span class="value">{{ formatTime(examInfo?.start_time) }}</span>
            </div>
            <div class="info-item">
              <label>结束时间：</label>
              <span class="value">{{ formatTime(examInfo?.end_time) }}</span>
            </div>
            <div class="info-item">
              <label>创建时间：</label>
              <span class="value">{{ formatTime(examInfo?.created_at) }}</span>
            </div>
            <div class="info-item">
              <label>发布时间：</label>
              <span class="value">{{ formatTime(examInfo?.published_at) }}</span>
            </div>
          </div>
        </div>

        <!-- 时间剩余信息 -->
        <div v-if="timeRemaining" class="time-remaining">
          <i class="el-icon-time"></i>
          <span v-if="!timeRemaining.has_ended" class="remaining-text">
            考试剩余时间：{{ timeRemaining.remaining_formatted }}
          </span>
          <span v-else class="ended-text">
            考试已结束
          </span>
        </div>
      </el-card>

      <!-- 考试统计概览 -->
      <div class="stats-overview">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-number">{{ examStats?.total_students || 0 }}</div>
                <div class="stat-label">参考学生数</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-number">{{ examStats?.completed_records || 0 }}</div>
                <div class="stat-label">完成考试数</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-number">{{ examStats?.average_score || 0 }}</div>
                <div class="stat-label">平均分</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-number">{{ examStats?.completion_rate || 0 }}%</div>
                <div class="stat-label">完成率</div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </div>

    <!-- 标签页导航 -->
    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <el-tab-pane label="学生成绩" name="studentScores">
        <!-- 学生成绩表格 -->
        <el-card class="tab-content-card">
          <div slot="header" class="card-header">
            <h3>学生成绩列表</h3>
            <div class="header-actions">
              <el-select
                v-model="sortBy"
                placeholder="排序方式"
                size="small"
                style="width: 150px;"
                @change="loadStudentScores"
              >
                <el-option
                  v-for="option in sortingOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>
            </div>
          </div>

          <div v-if="loading.studentScores" class="table-loading">
            <el-skeleton :rows="5" animated />
          </div>

          <div v-else>
            <!-- 成绩统计 -->
            <div class="score-stats">
              <el-row :gutter="20">
                <el-col :span="6">
                  <div class="score-stat-item">
                    <div class="stat-label">平均分</div>
                    <div class="stat-value">{{ scoreStatistics?.average_score || 0 }}</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="score-stat-item">
                    <div class="stat-label">最高分</div>
                    <div class="stat-value">{{ scoreStatistics?.max_score || 0 }}</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="score-stat-item">
                    <div class="stat-label">最低分</div>
                    <div class="stat-value">{{ scoreStatistics?.min_score || 0 }}</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="score-stat-item">
                    <div class="stat-label">中位数</div>
                    <div class="stat-value">{{ scoreStatistics?.median_score || 0 }}</div>
                  </div>
                </el-col>
              </el-row>
            </div>

            <!-- 分数分布图表（基于全部已完成记录，不随分页变化） -->
            <div v-if="studentScores.length > 0 || scoreDistribution.length > 0" class="chart-section">
              <h4>
                分数分布图表
                <el-tag size="mini" type="info" style="margin-left: 8px;">
                  全部 {{ pagination.total_count || 0 }} 份答卷
                </el-tag>
              </h4>
              <div ref="scoreDistributionChart" style="width: 100%; height: 300px; margin-top: 20px;"></div>
            </div>

            <!-- 学生成绩表格 -->
            <el-table
              :data="studentScores"
              v-loading="loading.studentScores"
              style="width: 100%; margin-top: 20px;"
            >
              <el-table-column label="排名" width="80">
                <template slot-scope="scope">
                  {{ calculateRank(scope.$index) }}
                </template>
              </el-table-column>
              
              <el-table-column prop="student_name" label="姓名" width="120">
                <template slot-scope="scope">
                  <div class="student-info">
                    <div class="student-name">{{ scope.row.student_name }}</div>
                    <div class="student-account">{{ scope.row.student_account }}</div>
                  </div>
                </template>
              </el-table-column>
              
              <el-table-column prop="class" label="班级" width="100" />
              
              <el-table-column prop="total_score" label="总分" width="100" sortable>
                <template slot-scope="scope">
                  <span class="score-value">{{ scope.row.total_score }}</span>
                </template>
              </el-table-column>
              
              <el-table-column prop="score_rate" label="得分率" width="100">
                <template slot-scope="scope">
                  <el-progress
                    :percentage="scope.row.score_rate"
                    :color="getScoreRateColor(scope.row.score_rate)"
                    :show-text="false"
                    style="width: 100px;"
                  />
                  <span style="margin-left: 5px;">{{ scope.row.score_rate }}%</span>
                </template>
              </el-table-column>
              
              <el-table-column prop="answer_stats.accuracy_rate" label="正确率" width="100">
                <template slot-scope="scope">
                  <span>{{ scope.row.answer_stats.accuracy_rate }}%</span>
                </template>
              </el-table-column>
              
              <el-table-column prop="time_used" label="用时" width="120">
                <template slot-scope="scope">
                  {{ scope.row.formatted_time_used }}
                </template>
              </el-table-column>
              
              <el-table-column prop="submit_time" label="提交时间" width="180">
                <template slot-scope="scope">
                  {{ formatDateTime(scope.row.submit_time) }}
                </template>
              </el-table-column>
              
              <el-table-column label="状态" width="100">
                <template slot-scope="scope">
                  <el-tag
                    size="small"
                    :type="getStatusTagType(scope.row.status)"
                  >
                    {{ scope.row.status_display }}
                  </el-tag>
                  <el-tag
                    v-if="scope.row.is_auto_submitted"
                    size="mini"
                    type="warning"
                    style="margin-left: 4px;"
                  >
                    超时
                  </el-tag>
                </template>
              </el-table-column>
              
              <el-table-column label="操作" width="120" fixed="right">
                <template slot-scope="scope">
                  <el-button
                    type="text"
                    size="small"
                    @click="viewStudentAnswers(scope.row)"
                    :disabled="!scope.row.exam_record_id"
                  >
                    查看答题
                  </el-button>
                </template>
              </el-table-column>
            </el-table>

            <!-- 分页 -->
            <div class="pagination-container">
              <el-pagination
                @size-change="handlePageSizeChange"
                @current-change="handlePageChange"
                :current-page="pagination.current_page"
                :page-sizes="[10, 20, 50, 100]"
                :page-size="pagination.page_size"
                layout="total, sizes, prev, pager, next, jumper"
                :total="pagination.total_count"
              />
            </div>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="题目分析" name="questionAnalysis">
        <!-- 题目分析 -->
        <el-card class="tab-content-card">
          <div slot="header" class="card-header">
            <h3>题目分析</h3>
            <div class="header-actions">
              <el-tag type="info">
                平均正确率：{{ questionOverallStats?.avg_correct_rate || 0 }}%
              </el-tag>
            </div>
          </div>

          <div v-if="loading.questionAnalysis" class="table-loading">
            <el-skeleton :rows="5" animated />
          </div>

          <div v-else>
            <!-- 最难和最易题目 -->
            <div class="difficulty-highlights">
              <el-row :gutter="20">
                <el-col :span="12">
                  <el-card shadow="never" class="highlight-card hardest">
                    <div slot="header" class="highlight-header">
                      <i class="el-icon-warning"></i>
                      <span>最难题目</span>
                    </div>
                    <div v-if="hardestQuestion" class="highlight-content">
                      <div class="question-info">
                        <div class="question-order">第{{ hardestQuestion.order }}题</div>
                        <div class="question-content">{{ hardestQuestion.content }}</div>
                      </div>
                      <div class="difficulty-stats">
                        <div class="stat-item">
                          <span class="label">正确率：</span>
                          <span class="value">{{ hardestQuestion.statistics.correct_rate }}%</span>
                        </div>
                        <div class="stat-item">
                          <span class="label">难度：</span>
                          <span class="value">{{ hardestQuestion.statistics.difficulty_level }}</span>
                        </div>
                      </div>
                    </div>
                    <div v-else class="empty-hint">暂无数据</div>
                  </el-card>
                </el-col>
                <el-col :span="12">
                  <el-card shadow="never" class="highlight-card easiest">
                    <div slot="header" class="highlight-header">
                      <i class="el-icon-success"></i>
                      <span>最易题目</span>
                    </div>
                    <div v-if="easiestQuestion" class="highlight-content">
                      <div class="question-info">
                        <div class="question-order">第{{ easiestQuestion.order }}题</div>
                        <div class="question-content">{{ easiestQuestion.content }}</div>
                      </div>
                      <div class="difficulty-stats">
                        <div class="stat-item">
                          <span class="label">正确率：</span>
                          <span class="value">{{ easiestQuestion.statistics.correct_rate }}%</span>
                        </div>
                        <div class="stat-item">
                          <span class="label">难度：</span>
                          <span class="value">{{ easiestQuestion.statistics.difficulty_level }}</span>
                        </div>
                      </div>
                    </div>
                    <div v-else class="empty-hint">暂无数据</div>
                  </el-card>
                </el-col>
              </el-row>
            </div>

            <!-- 题目正确率图表 -->
            <div v-if="questionAnalysis.length > 0" class="chart-section">
              <h4>题目正确率分布</h4>
              <div ref="questionAnalysisChart" style="width: 100%; height: 300px; margin-top: 20px;"></div>
            </div>

            <!-- 题目分析表格 -->
            <el-table
              :data="questionAnalysis"
              v-loading="loading.questionAnalysis"
              style="width: 100%; margin-top: 20px;"
            >
              <el-table-column prop="order" label="题号" width="80" sortable />
              
              <el-table-column prop="content" label="题目内容" min-width="200">
                <template slot-scope="scope">
                  <div class="question-content-cell">
                    <div class="content-text">{{ scope.row.content }}</div>
                    <div v-if="scope.row.knowledge_points.length" class="knowledge-tags">
                      <el-tag
                        v-for="(point, idx) in scope.row.knowledge_points.slice(0, 2)"
                        :key="idx"
                        size="mini"
                        type="info"
                      >
                        {{ point }}
                      </el-tag>
                      <el-tag
                        v-if="scope.row.knowledge_points.length > 2"
                        size="mini"
                      >
                        +{{ scope.row.knowledge_points.length - 2 }}
                      </el-tag>
                    </div>
                  </div>
                </template>
              </el-table-column>
              
              <el-table-column label="正确率" width="150" sortable>
                <template slot-scope="scope">
                  <div class="correct-rate-cell">
                    <el-progress
                      :percentage="scope.row.statistics.correct_rate"
                      :color="getCorrectRateColor(scope.row.statistics.correct_rate)"
                      :show-text="false"
                      style="width: 100px;"
                    />
                    <span style="margin-left: 5px;">{{ scope.row.statistics.correct_rate }}%</span>
                  </div>
                </template>
              </el-table-column>
              
              <el-table-column label="答题情况" width="150">
                <template slot-scope="scope">
                  <div class="answer-stats">
                    <div class="correct-count">
                      <i class="el-icon-check" style="color: #67C23A;"></i>
                      <span>{{ scope.row.statistics.correct_answers }}</span>
                    </div>
                    <div class="incorrect-count">
                      <i class="el-icon-close" style="color: #F56C6C;"></i>
                      <span>{{ scope.row.statistics.incorrect_answers }}</span>
                    </div>
                  </div>
                </template>
              </el-table-column>
              
              <el-table-column prop="statistics.average_score" label="平均得分" width="120" sortable>
                <template slot-scope="scope">
                  <span>{{ scope.row.statistics.average_score }} / {{ scope.row.score }}</span>
                </template>
              </el-table-column>
              
              <el-table-column label="难度等级" width="120" sortable>
                <template slot-scope="scope">
                  <el-tag
                    size="small"
                    :type="getDifficultyTagType(scope.row.statistics.difficulty_level)"
                  >
                    {{ scope.row.statistics.difficulty_level }}
                  </el-tag>
                </template>
              </el-table-column>
              
              <el-table-column label="做错学生" width="120">
                <template slot-scope="scope">
                  <el-button
                    type="text"
                    size="small"
                    @click="viewWrongStudents(scope.row)"
                  >
                    {{ scope.row.wrong_students.count }} 人
                  </el-button>
                </template>
              </el-table-column>
              
              <el-table-column label="操作" width="100" fixed="right">
                <template slot-scope="scope">
                  <el-button
                    type="text"
                    size="small"
                    @click="viewQuestionDetail(scope.row)"
                  >
                    详情
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="知识点分析" name="knowledgeAnalysis">
        <!-- 知识点分析 -->
        <el-card class="tab-content-card">
          <div slot="header" class="card-header">
            <h3>知识点分析</h3>
            <div class="header-actions">
              <el-tag type="info">
                平均掌握率：{{ knowledgeSummary?.avg_mastery_rate || 0 }}%
              </el-tag>
            </div>
          </div>

          <div v-if="loading.knowledgeAnalysis" class="table-loading">
            <el-skeleton :rows="5" animated />
          </div>

          <div v-else>
            <!-- 知识点掌握率统计 -->
            <div class="knowledge-stats">
              <el-row :gutter="20">
                <el-col :span="8">
                  <div class="knowledge-stat-item">
                    <div class="stat-label">知识点总数</div>
                    <div class="stat-value">{{ knowledgeSummary?.total_knowledge_points || 0 }}</div>
                  </div>
                </el-col>
                <el-col :span="8">
                  <div class="knowledge-stat-item">
                    <div class="stat-label">平均掌握率</div>
                    <div class="stat-value">{{ knowledgeSummary?.avg_mastery_rate || 0 }}%</div>
                  </div>
                </el-col>
                <el-col :span="8">
                  <div class="knowledge-stat-item">
                    <div class="stat-label">平均正确率</div>
                    <div class="stat-value">{{ knowledgeSummary?.avg_correct_rate || 0 }}%</div>
                  </div>
                </el-col>
              </el-row>
            </div>

            <!-- 知识点掌握率图表 -->
            <div v-if="knowledgeAnalysis.length > 0" class="chart-section">
              <h4>知识点掌握情况</h4>
              <div ref="knowledgeAnalysisChart" style="width: 100%; height: 300px; margin-top: 20px;"></div>
            </div>

            <!-- 学习建议 -->
            <div v-if="knowledgeRecommendations.length" class="recommendations">
              <h4><i class="el-icon-info"></i> 学习建议</h4>
              <div class="recommendation-list">
                <div
                  v-for="(recommendation, idx) in knowledgeRecommendations"
                  :key="idx"
                  class="recommendation-item"
                  :class="recommendation.priority"
                >
                  <div class="rec-header">
                    <span class="title">{{ recommendation.title }}</span>
                    <el-tag
                      size="mini"
                      :type="getPriorityTagType(recommendation.priority)"
                    >
                      {{ recommendation.priority === 'high' ? '高优先级' : (recommendation.priority === 'medium' ? '中优先级' : '低优先级') }}
                    </el-tag>
                  </div>
                  <div class="rec-content">{{ recommendation.content }}</div>
                  <div v-if="recommendation.details" class="rec-details">
                    <div
                      v-for="(detail, detailIdx) in recommendation.details"
                      :key="detailIdx"
                      class="detail-item"
                    >
                      <span class="knowledge">{{ detail.knowledge }}</span>
                      <span class="rate">掌握率：{{ detail.mastery_rate }}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 最薄弱知识点 -->
            <div v-if="weakestKnowledge.length" class="knowledge-section">
              <h4><i class="el-icon-warning"></i> 最薄弱知识点（需重点关注）</h4>
              <el-table
                :data="weakestKnowledge"
                style="width: 100%;"
                class="knowledge-table"
              >
                <el-table-column prop="knowledge_name" label="知识点" min-width="150" />
                <el-table-column label="掌握率" width="150">
                  <template slot-scope="scope">
                    <el-progress
                      :percentage="scope.row.avg_score_rate"
                      :color="getMasteryRateColor(scope.row.avg_score_rate)"
                      :show-text="false"
                      style="width: 100px;"
                    />
                    <span style="margin-left: 5px;">{{ scope.row.avg_score_rate }}%</span>
                  </template>
                </el-table-column>
                <el-table-column label="掌握水平" width="120">
                  <template slot-scope="scope">
                    <el-tag
                      size="small"
                      :type="getMasteryTagType(scope.row.level)"
                    >
                      {{ scope.row.level }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="avg_correct_rate" label="正确率" width="100">
                  <template slot-scope="scope">
                    <span>{{ scope.row.avg_correct_rate }}%</span>
                  </template>
                </el-table-column>
                <el-table-column prop="total_questions" label="相关题数" width="100" />
                <el-table-column label="相关题目" width="150">
                  <template slot-scope="scope">
                    <div class="related-questions">
                      <el-tag
                        v-for="q in scope.row.related_questions.slice(0, 3)"
                        :key="q.question_id"
                        size="mini"
                      >
                        第{{ q.order }}题
                      </el-tag>
                      <el-tag
                        v-if="scope.row.related_questions.length > 3"
                        size="mini"
                      >
                        +{{ scope.row.related_questions.length - 3 }}
                      </el-tag>
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <!-- 最掌握知识点 -->
            <div v-if="strongestKnowledge.length" class="knowledge-section">
              <h4><i class="el-icon-success"></i> 最掌握知识点</h4>
              <el-table
                :data="strongestKnowledge"
                style="width: 100%;"
                class="knowledge-table"
              >
                <el-table-column prop="knowledge_name" label="知识点" min-width="150" />
                <el-table-column label="掌握率" width="150">
                  <template slot-scope="scope">
                    <el-progress
                      :percentage="scope.row.avg_score_rate"
                      :color="getMasteryRateColor(scope.row.avg_score_rate)"
                      :show-text="false"
                      style="width: 100px;"
                    />
                    <span style="margin-left: 5px;">{{ scope.row.avg_score_rate }}%</span>
                  </template>
                </el-table-column>
                <el-table-column label="掌握水平" width="120">
                  <template slot-scope="scope">
                    <el-tag
                      size="small"
                      :type="getMasteryTagType(scope.row.level)"
                    >
                      {{ scope.row.level }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="avg_correct_rate" label="正确率" width="100" />
                <el-table-column prop="total_questions" label="相关题数" width="100" />
                <el-table-column label="相关题目" width="150">
                  <template slot-scope="scope">
                    <div class="related-questions">
                      <el-tag
                        v-for="q in scope.row.related_questions.slice(0, 3)"
                        :key="q.question_id"
                        size="mini"
                      >
                        第{{ q.order }}题
                      </el-tag>
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <!-- 全部知识点 -->
            <div v-if="knowledgeAnalysis.length" class="knowledge-section">
              <h4><i class="el-icon-collection"></i> 全部知识点</h4>
              <el-table
                :data="knowledgeAnalysis"
                style="width: 100%;"
                class="knowledge-table"
              >
                <el-table-column prop="knowledge_name" label="知识点" min-width="150" />
                <el-table-column label="掌握率" width="150" sortable>
                  <template slot-scope="scope">
                    <el-progress
                      :percentage="scope.row.avg_score_rate"
                      :color="getMasteryRateColor(scope.row.avg_score_rate)"
                      :show-text="false"
                      style="width: 100px;"
                    />
                    <span style="margin-left: 5px;">{{ scope.row.avg_score_rate }}%</span>
                  </template>
                </el-table-column>
                <el-table-column label="掌握水平" width="120" sortable>
                  <template slot-scope="scope">
                    <el-tag
                      size="small"
                      :type="getMasteryTagType(scope.row.level)"
                    >
                      {{ scope.row.level }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="avg_correct_rate" label="正确率" width="100" sortable />
                <el-table-column prop="total_questions" label="相关题数" width="100" />
                <el-table-column label="相关题目" width="150">
                  <template slot-scope="scope">
                    <div class="related-questions">
                      <el-tag
                        v-for="q in scope.row.related_questions.slice(0, 2)"
                        :key="q.question_id"
                        size="mini"
                      >
                        第{{ q.order }}题
                      </el-tag>
                      <el-tag
                        v-if="scope.row.related_questions.length > 2"
                        size="mini"
                      >
                        +{{ scope.row.related_questions.length - 2 }}
                      </el-tag>
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- 查看做错学生对话框 -->
    <el-dialog
      title="做错学生列表"
      :visible.sync="wrongStudentsDialog.visible"
      width="600px"
    >
      <div v-if="wrongStudentsDialog.loading" class="dialog-loading">
        <el-skeleton :rows="3" animated />
      </div>
      <div v-else>
        <el-table
          :data="wrongStudentsDialog.students"
          style="width: 100%"
        >
          <el-table-column prop="student_name" label="姓名" width="100" />
          <el-table-column prop="student_account" label="学号" width="120" />
          <el-table-column prop="class" label="班级" width="100" />
          <el-table-column prop="student_score" label="得分" width="80">
            <template slot-scope="scope">
              <span class="wrong-score">{{ scope.row.student_score }}</span>
            </template>
          </el-table-column>
        </el-table>
        <div v-if="wrongStudentsDialog.total > wrongStudentsDialog.students.length" class="more-hint">
          等{{ wrongStudentsDialog.total - wrongStudentsDialog.students.length }}人
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="wrongStudentsDialog.visible = false">关闭</el-button>
      </span>
    </el-dialog>

    <!-- 查看学生答题详情对话框 -->
    <el-dialog
      :title="studentAnswerDialog.title"
      :visible.sync="studentAnswerDialog.visible"
      width="90%"
      top="5vh"
      class="student-answer-dialog"
    >
      <div v-if="studentAnswerDialog.loading" class="dialog-loading">
        <el-skeleton :rows="5" animated />
      </div>
      <div v-else-if="studentAnswerDialog.data" class="student-answer-detail">
        <!-- 学生头部信息和操作 -->
        <div class="student-header">
          <div class="student-info">
            <h3>{{ studentAnswerDialog.data.student_info?.student_name || studentAnswerDialog.data.student_name }}</h3>
            <div class="student-details">
              <span>学号：{{ studentAnswerDialog.data.student_info?.student_account || studentAnswerDialog.data.student_account }}</span>
              <span>班级：{{ studentAnswerDialog.data.student_info?.class || studentAnswerDialog.data.class || '未设置' }}</span>
              <span>总分：<strong :class="getTotalScoreClass(studentAnswerDialog.data)">{{ studentAnswerDialog.data.total_score }}</strong> / {{ studentAnswerDialog.data.exam_total_score }}</span>
              <span>得分率：{{ studentAnswerDialog.data.score_percentage || studentAnswerDialog.data.statistics?.score_rate || 0 }}%</span>
            </div>
            <div class="student-status">
              <el-tag
                :type="getStatusTagType(studentAnswerDialog.data.status)"
                size="small"
              >
                {{ studentAnswerDialog.data.status_display }}
              </el-tag>
              <el-tag
                v-if="studentAnswerDialog.data.is_auto_submitted"
                type="warning"
                size="small"
                style="margin-left: 8px;"
              >
                超时自动提交
              </el-tag>
              <el-tag
                v-if="studentAnswerDialog.data.is_score_modified"
                type="info"
                size="small"
                style="margin-left: 8px;"
              >
                分数已修改
              </el-tag>
            </div>
          </div>
          
          <!-- 老师操作区域 -->
          <div v-if="studentAnswerDialog.data.can_modify_score || studentAnswerDialog.data.can_confirm_grading" 
               class="teacher-actions">
            <div class="action-buttons">
              <el-button
                v-if="studentAnswerDialog.data.can_modify_score"
                type="primary"
                size="small"
                @click="openBatchScoreDialog"
                :disabled="studentAnswerDialog.scoreModified"
              >
                <i class="el-icon-edit"></i>
                批量修改分数
              </el-button>
              <el-button
                v-if="studentAnswerDialog.data.can_confirm_grading"
                type="success"
                size="small"
                @click="confirmGrading"
                :disabled="studentAnswerDialog.isConfirming"
              >
                <i class="el-icon-check"></i>
                确认批改
              </el-button>
            </div>
            
            <div v-if="studentAnswerDialog.data.original_total_score !== undefined" 
                 class="score-compare">
              <span>原始总分：{{ studentAnswerDialog.data.original_total_score }}</span>
              <span>当前总分：{{ studentAnswerDialog.data.total_score }}</span>
              <span v-if="studentAnswerDialog.data.total_score !== studentAnswerDialog.data.original_total_score" 
                    class="score-diff">
                差值：{{ (studentAnswerDialog.data.total_score - studentAnswerDialog.data.original_total_score).toFixed(2) }}
              </span>
            </div>
          </div>
        </div>
        
        <!-- 答题详情 -->
        <div class="answer-questions">
          <h3>答题详情</h3>
          <div v-for="(question, index) in studentAnswerDialog.data.question_results" 
               :key="index" 
               class="answer-question-item"
               :class="{'question-incorrect': !question.is_correct}">
            <!-- 题目信息 -->
            <div class="question-info">
              <div class="question-header">
                <span class="question-order">第{{ question.order }}题</span>
                <span class="question-score">分值：{{ question.score }}</span>
                
                <!-- 分数显示和编辑 -->
                <div class="student-score-section">
                  <span class="score-label">得分：</span>
                  <span v-if="!question.editing" 
                        class="student-score-display"
                        :class="getScoreClass(question)"
                        @dblclick="startEditScore(question, index)">
                    {{ question.student_score || 0 }}
                    <i v-if="question.is_score_modified" 
                       class="el-icon-edit" 
                       style="margin-left: 4px; font-size: 12px;"
                       :title="`修改理由：${question.score_modified_reason || '无'}`"></i>
                  </span>
                  
                  <!-- 分数编辑输入框 -->
                  <div v-else class="score-edit-section">
                    <el-input-number
                      v-model="question.editingScore"
                      :min="0"
                      :max="question.score"
                      :step="0.5"
                      size="mini"
                      style="width: 100px;"
                      @change="validateScore(question, index)"
                    ></el-input-number>
                    <el-button
                      type="success"
                      size="mini"
                      icon="el-icon-check"
                      style="margin-left: 8px;"
                      @click="saveScore(question, index)"
                    ></el-button>
                    <el-button
                      type="info"
                      size="mini"
                      icon="el-icon-close"
                      @click="cancelEditScore(question, index)"
                    ></el-button>
                  </div>
                  
                  <!-- 修改原因（如果分数被修改过） -->
                  <div v-if="question.is_score_modified && question.score_modified_reason" 
                       class="score-modify-reason">
                    <i class="el-icon-chat-dot-round"></i>
                    <span>{{ question.score_modified_reason }}</span>
                    <span v-if="question.score_modified_by_name" class="modifier">
                      （{{ question.score_modified_by_name }} 修改于 {{ formatTime(question.score_modified_at) }}）
                    </span>
                  </div>
                </div>
                
                <el-tag
                  size="small"
                  :type="question.is_correct ? 'success' : 'danger'"
                >
                  {{ question.is_correct ? '正确' : '错误' }}
                </el-tag>
              </div>
              
              <!-- 题目内容 -->
              <div v-if="question.content" class="question-content-section">
                <h4>题目内容：</h4>
                <div class="question-content" v-html="renderQuestionContent(question)"></div>
                <div v-if="question.question_image" class="question-content">
                  <el-image
                    :preview-src-list="[question.question_image]"
                    :src="question.question_image"
                    fit="contain"
                    lazy>
                    <div slot="error" class="image-slot">
                      <i class="el-icon-picture-outline"></i>
                    </div>
                  </el-image>
                </div>

                
                <!-- 知识点 -->
                <div v-if="question.knowledge_details && question.knowledge_details.length" 
                     class="knowledge-tags">
                  <span class="knowledge-label">知识点：</span>
                  <el-tag
                    v-for="(knowledge, kIndex) in question.knowledge_details.slice(0, 3)"
                    :key="kIndex"
                    size="mini"
                    type="info"
                  >
                    {{ knowledge.full_name || knowledge.name }}
                  </el-tag>
                </div>
              </div>
              
              <!-- 学生答案 -->
              <div v-if="question.student_answers && question.student_answers.length" class="student-answer-section">
                <h4>学生答案：</h4>
                <div class="student-answers">
                  <div v-for="(studentAnswer, idx) in question.student_answers" 
                       :key="idx" 
                       class="answer-item"
                       :class="getAnswerClass(question, idx)">
                    <span class="answer-index">第{{ idx + 1 }}空：</span>
                    <span class="answer-value" v-html="escapeHtml(studentAnswer) || '未填写'"></span>
                  </div>
                </div>
              </div>
              
              <!-- 正确答案 -->
              <div v-if="question.correct_answers && question.correct_answers.length" class="correct-answer-section">
                <h4>正确答案：</h4>
                <div class="correct-answers">
                  <div v-for="(correctAnswer, idx) in question.correct_answers" 
                       :key="idx" 
                       class="answer-item">
                    <span class="answer-index">第{{ idx + 1 }}空：</span>
                    <span class="answer-value correct" v-html="escapeHtml(correctAnswer)"></span>
                  </div>
                </div>
              </div>
              
              <!-- 解析（如果有） -->
              <div v-if="question.remark" class="question-remark">
                <h4>解析：</h4>
                <p>{{ question.remark }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="studentAnswerDialog.visible = false">关闭</el-button>
        <el-button
          v-if="studentAnswerDialog.data && studentAnswerDialog.data.can_confirm_grading"
          type="success"
          @click="confirmGrading"
          :loading="studentAnswerDialog.isConfirming"
        >
          <i class="el-icon-check"></i>
          确认批改
        </el-button>
      </span>
    </el-dialog>

    <!-- 批量修改分数对话框 -->
    <el-dialog
      title="批量修改分数"
      :visible.sync="batchScoreDialog.visible"
      width="600px"
      @close="closeBatchScoreDialog"
    >
      <div v-if="batchScoreDialog.loading" class="dialog-loading">
        <el-skeleton :rows="3" animated />
      </div>
      <div v-else>
        <div class="batch-score-info">
          <p>当前总分：{{ studentAnswerDialog.data?.total_score || 0 }} / {{ studentAnswerDialog.data?.exam_total_score || 0 }}</p>
          <p>修改后总分：<strong>{{ batchScoreDialog.newTotalScore }}</strong></p>
        </div>
        
        <el-table
          :data="batchScoreDialog.scoreUpdates"
          style="width: 100%; margin: 20px 0;"
          max-height="300"
        >
          <el-table-column prop="order" label="题号" width="80">
            <template slot-scope="scope">
              第{{ scope.row.order }}题
            </template>
          </el-table-column>
          <el-table-column prop="content" label="题目" min-width="150">
            <template slot-scope="scope">
              <div class="question-preview">{{ scope.row.content | truncate(30) }}</div>
            </template>
          </el-table-column>
          <el-table-column prop="score" label="分值" width="80" />
          <el-table-column label="原始得分" width="100">
            <template slot-scope="scope">
              {{ scope.row.original_score }}
            </template>
          </el-table-column>
          <el-table-column label="修改为" width="150">
            <template slot-scope="scope">
              <el-input-number
                v-model="scope.row.new_score"
                :min="0"
                :max="scope.row.score"
                :step="0.5"
                size="small"
                style="width: 100px;"
                @change="updateTotalScore"
              ></el-input-number>
            </template>
          </el-table-column>
          <el-table-column label="修改原因" width="150">
            <template slot-scope="scope">
              <el-input
                v-model="scope.row.reason"
                size="small"
                placeholder="选填"
                @input="scope.row.hasReason = !!scope.row.reason"
              ></el-input>
            </template>
          </el-table-column>
        </el-table>
        
        <div class="batch-score-actions">
          <el-button
            type="info"
            size="small"
            @click="resetAllScores"
          >
            重置所有分数
          </el-button>
          <el-button
            type="primary"
            size="small"
            @click="applyScoreChanges"
          >
            应用所有修改
          </el-button>
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="batchScoreDialog.visible = false">取消</el-button>
        <el-button
          type="primary"
          @click="submitBatchScoreUpdate"
          :loading="batchScoreDialog.submitting"
        >
          提交修改
        </el-button>
      </span>
    </el-dialog>

    <!-- 查看题目详情对话框 -->
    <el-dialog
      title="题目详情"
      :visible.sync="questionDetailDialog.visible"
      width="80%"
      top="5vh"
    >
      <div v-if="questionDetailDialog.loading" class="dialog-loading">
        <el-skeleton :rows="5" animated />
      </div>
      <div v-else-if="questionDetailDialog.data" class="question-detail">
        <!-- 题目信息 -->
        <div class="question-info">
          <h3>第{{ questionDetailDialog.data.order }}题</h3>
          <div class="question-meta">
            <el-tag
              :type="getDifficultyTagType(questionDetailDialog.data.statistics.difficulty_level)"
            >
              {{ questionDetailDialog.data.statistics.difficulty_level }}
            </el-tag>
            <span>分值：{{ questionDetailDialog.data.score }}</span>
            <span>正确率：{{ questionDetailDialog.data.statistics.correct_rate }}%</span>
          </div>
        </div>

        <!-- 题目内容 -->
        <div class="question-content">
          <h4>题目内容</h4>
          <div class="content-text" v-html="renderQuestionContent(questionDetailDialog.data)"></div>
        </div>

        <!-- 知识点 -->
        <div v-if="questionDetailDialog.data.knowledge_points && questionDetailDialog.data.knowledge_points.length" class="knowledge-points">
          <h4>知识点</h4>
          <div class="knowledge-tags">
            <el-tag
              v-for="point in questionDetailDialog.data.knowledge_points"
              :key="point"
              type="info"
              size="small"
            >
              {{ point }}
            </el-tag>
          </div>
        </div>

        <!-- 正确答案 -->
        <div v-if="questionDetailDialog.data.correct_answers" class="correct-answers">
          <h4>正确答案</h4>
          <div class="answers">
            <div v-for="(answer, index) in questionDetailDialog.data.correct_answers" :key="index" class="answer-item">
              <span class="answer-index">第{{ index + 1 }}空：</span>
              <span class="answer-value" v-html="escapeHtml(answer)"></span>
            </div>
          </div>
        </div>

        <!-- 统计信息 -->
        <div class="question-stats">
          <h4>统计信息</h4>
          <el-row :gutter="20">
            <el-col :span="6">
              <div class="stat-item">
                <div class="stat-label">答题人数</div>
                <div class="stat-value">{{ questionDetailDialog.data.statistics.total_answers }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-item">
                <div class="stat-label">正确人数</div>
                <div class="stat-value">{{ questionDetailDialog.data.statistics.correct_answers }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-item">
                <div class="stat-label">平均得分</div>
                <div class="stat-value">{{ questionDetailDialog.data.statistics.average_score }}</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="stat-item">
                <div class="stat-label">难度系数</div>
                <div class="stat-value">{{ questionDetailDialog.data.statistics.difficulty_coefficient }}</div>
              </div>
            </el-col>
          </el-row>
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="questionDetailDialog.visible = false">关闭</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import echarts, { getChartInstance } from '@/utils/echarts';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default {
  name: 'ExamAnalysis',
  filters: {
    truncate(value, length) {
      if (!value) return '';
      if (value.length <= length) return value;
      return value.substring(0, length) + '...';
    }
  },
  data() {
    return {
      examId: null,
      
      // 加载状态
      loading: {
        basicInfo: true,
        studentScores: false,
        questionAnalysis: false,
        knowledgeAnalysis: false
      },
      
      // 刷新状态
      refreshing: false,
      
      // 当前激活的标签页
      activeTab: 'studentScores',
      
      // 试卷基本信息
      examInfo: null,
      examStats: null,
      timeRemaining: null,
      
      // 学生成绩相关
      studentScores: [],
      pagination: {
        current_page: 1,
        page_size: 20,
        total_count: 0
      },
      sortBy: 'score_desc',
      sortingOptions: [],
      scoreStatistics: null,
      // 分数分布（由后端基于全部记录计算，不随分页变化）
      scoreDistribution: [],
      
      // 题目分析相关
      questionAnalysis: [],
      questionOverallStats: null,
      hardestQuestion: null,
      easiestQuestion: null,
      questionChartConfig: null,
      
      // 知识点分析相关
      knowledgeAnalysis: [],
      knowledgeSummary: null,
      weakestKnowledge: [],
      strongestKnowledge: [],
      knowledgeRecommendations: [],
      knowledgeChartConfig: null,
      
      // 图表实例
      scoreDistributionChart: null,
      questionAnalysisChart: null,
      knowledgeAnalysisChart: null,
      
      // 对话框
      wrongStudentsDialog: {
        visible: false,
        loading: false,
        students: [],
        total: 0
      },
      
      studentAnswerDialog: {
        visible: false,
        loading: false,
        data: null,
        title: '学生答题详情',
        isConfirming: false,
        scoreModified: false
      },
      
      // 批量修改分数对话框
      batchScoreDialog: {
        visible: false,
        loading: false,
        submitting: false,
        scoreUpdates: [],
        newTotalScore: 0
      },
      
      questionDetailDialog: {
        visible: false,
        loading: false,
        data: null
      },
      
      // 导出状态
      exporting: false,
      
      // 图表 resize 防抖定时器
      resizeTimer: null
    };
  },
  
  computed: {
    // 计算总分类
    getTotalScoreClass() {
      return (data) => {
        if (!data) return '';
        const percentage = (data.total_score / data.exam_total_score) * 100;
        if (percentage >= 85) return 'total-score-excellent';
        if (percentage >= 70) return 'total-score-good';
        if (percentage >= 60) return 'total-score-medium';
        return 'total-score-poor';
      };
    }
  },
  
  created() {
    this.examId = this.$route.params.examId || this.$route.query.examId;
    this.loadBasicInfo();
  },
  
  mounted() {
    // 监听窗口大小变化，重新渲染图表
    window.addEventListener('resize', this.handleResize);
  },
  
  beforeDestroy() {
    // 移除事件监听
    window.removeEventListener('resize', this.handleResize);
    
    // 清理防抖定时器
    if (this.resizeTimer) {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = null;
    }
    
    // 销毁ECharts实例
    this.disposeCharts();
  },
  
  methods: {
    // 销毁所有图表实例
    disposeCharts() {
      if (this.scoreDistributionChart) {
        this.scoreDistributionChart.dispose();
        this.scoreDistributionChart = null;
      }
      if (this.questionAnalysisChart) {
        this.questionAnalysisChart.dispose();
        this.questionAnalysisChart = null;
      }
      if (this.knowledgeAnalysisChart) {
        this.knowledgeAnalysisChart.dispose();
        this.knowledgeAnalysisChart = null;
      }
    },
    
    // 刷新所有数据
    async refreshAllData() {
      this.refreshing = true;
      try {
        // 根据当前激活的标签页刷新数据
        switch (this.activeTab) {
          case 'studentScores':
            await this.loadStudentScores();
            break;
          case 'questionAnalysis':
            await this.loadQuestionAnalysis();
            break;
          case 'knowledgeAnalysis':
            await this.loadKnowledgeAnalysis();
            break;
        }
        
        this.$message.success('数据刷新成功');
      } catch (error) {
        console.error('刷新数据失败:', error);
        this.$message.error('刷新数据失败');
      } finally {
        this.refreshing = false;
      }
    },
    
    // 加载试卷基本信息
    async loadBasicInfo() {
      this.loading.basicInfo = true;
      try {
        const response = await this.$axios.get(`/teacher-dashboard/basic-info/${this.examId}`);
        
        if (response.data && response.data.success) {
          const data = response.data.data;
          this.examInfo = data.exam_info;
          this.examStats = data.exam_stats;
          this.timeRemaining = data.time_remaining;
          
          // 加载学生成绩（默认激活的标签页）
          this.loadStudentScores();
        } else {
          this.$message.error(response.data?.message || '获取试卷信息失败');
        }
      } catch (error) {
        console.error('获取试卷信息失败:', error);
        this.$message.error('获取试卷信息失败');
      } finally {
        this.loading.basicInfo = false;
      }
    },
    
    // 加载学生成绩
    async loadStudentScores() {
      this.loading.studentScores = true;
      try {
        const params = {
          page: this.pagination.current_page,
          page_size: this.pagination.page_size,
          sort_by: this.sortBy
        };
        
        const response = await this.$axios.get(`/teacher-dashboard/student-scores/${this.examId}`, { params });
        
        if (response.data && response.data.success) {
          const data = response.data.data;
          this.studentScores = data.student_scores;
          this.pagination = data.pagination;
          this.sortingOptions = data.sorting?.options || [];
          this.scoreStatistics = data.statistics;
          // 后端基于「全部记录」计算好的分布，避免图表跟随分页变化
          this.scoreDistribution = data.score_distribution || [];
          
          // 渲染分数分布图表
          this.$nextTick(() => {
            this.renderScoreDistributionChart();
          });
        } else {
          this.$message.error(response.data?.message || '获取学生成绩失败');
        }
      } catch (error) {
        console.error('获取学生成绩失败:', error);
        this.$message.error('获取学生成绩失败');
      } finally {
        this.loading.studentScores = false;
      }
    },
    
    // 渲染分数分布图表
    // 注意：必须使用后端基于「全部记录」计算的分布，否则翻页时图表会跟着变
    renderScoreDistributionChart() {
      if (!this.$refs.scoreDistributionChart) {
        return;
      }
      
      let ranges = null;
      
      // 优先使用后端返回的全量分布数据
      if (Array.isArray(this.scoreDistribution) && this.scoreDistribution.length > 0) {
        ranges = this.scoreDistribution.map(item => ({
          range: item.range,
          count: item.count || 0
        }));
      } else if (this.studentScores.length > 0) {
        // 兜底：后端未提供分布时，使用当前页数据本地计算
        const scores = this.studentScores.map(s => s.total_score);
        const maxScore = this.examInfo?.total_score || 100;
        const rangeSize = maxScore / 10; // 分成10个区间
        
        ranges = [];
        for (let i = 0; i < 10; i++) {
          const start = i * rangeSize;
          const end = (i + 1) * rangeSize;
          ranges.push({
            range: `${start.toFixed(0)}-${end.toFixed(0)}`,
            count: 0
          });
        }
        scores.forEach(score => {
          const index = Math.min(Math.floor(score / rangeSize), 9);
          ranges[index].count++;
        });
      }
      
      if (!ranges) {
        return;
      }
      
      // 复用已有图表实例（避免每次翻页都 dispose + init，减少闪烁与开销）
      this.scoreDistributionChart = getChartInstance(
        this.$refs.scoreDistributionChart,
        this.scoreDistributionChart
      );
      
      const option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow'
          },
          formatter: '{b}<br/>人数: {c}'
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: ranges.map(r => r.range),
          axisLabel: {
            rotate: 45
          }
        },
        yAxis: {
          type: 'value',
          name: '人数'
        },
        series: [{
          name: '人数',
          type: 'bar',
          data: ranges.map(r => r.count),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#3498db' },
              { offset: 1, color: '#2ecc71' }
            ])
          },
          label: {
            show: true,
            position: 'top',
            formatter: '{c}'
          }
        }]
      };
      
      this.scoreDistributionChart.setOption(option, true);
    },
    
    // 加载题目分析
    async loadQuestionAnalysis() {
      this.loading.questionAnalysis = true;
      try {
        const response = await this.$axios.get(`/teacher-dashboard/question-analysis/${this.examId}`);
        
        if (response.data && response.data.success) {
          const data = response.data.data;
          this.questionAnalysis = data.questions || [];
          this.questionOverallStats = data.overall_stats;
          this.hardestQuestion = data.questions_by_difficulty?.hardest?.[0];
          this.easiestQuestion = data.questions_by_difficulty?.easiest?.[0];
          this.questionChartConfig = data.chart_config;
          
          // 渲染题目分析图表
          this.$nextTick(() => {
            this.renderQuestionAnalysisChart();
          });
        } else {
          this.$message.error(response.data?.message || '获取题目分析失败');
        }
      } catch (error) {
        console.error('获取题目分析失败:', error);
        this.$message.error('获取题目分析失败');
      } finally {
        this.loading.questionAnalysis = false;
      }
    },
    
    // 渲染题目分析图表
    renderQuestionAnalysisChart() {
      if (!this.$refs.questionAnalysisChart || this.questionAnalysis.length === 0) {
        return;
      }
      
      // 复用已有图表实例
      this.questionAnalysisChart = getChartInstance(
        this.$refs.questionAnalysisChart,
        this.questionAnalysisChart
      );
      
      // 准备数据
      const categories = this.questionAnalysis.map(q => `第${q.order}题`);
      const correctRates = this.questionAnalysis.map(q => q.statistics.correct_rate);
      const scores = this.questionAnalysis.map(q => q.score);
      
      const option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'cross',
            crossStyle: {
              color: '#999'
            }
          }
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: [{
          type: 'category',
          data: categories,
          axisPointer: {
            type: 'shadow'
          }
        }],
        yAxis: [{
          type: 'value',
          name: '正确率 (%)',
          min: 0,
          max: 100,
          axisLabel: {
            formatter: '{value}%'
          }
        }, {
          type: 'value',
          name: '分值',
          axisLabel: {
            formatter: '{value} 分'
          }
        }],
        series: [{
          name: '正确率',
          type: 'bar',
          data: correctRates,
          itemStyle: {
            color: function(params) {
              const rate = correctRates[params.dataIndex];
              if (rate >= 85) return '#2ecc71';
              if (rate >= 70) return '#3498db';
              if (rate >= 50) return '#f39c12';
              return '#e74c3c';
            }
          },
          label: {
            show: true,
            position: 'top',
            formatter: '{c}%'
          }
        }, {
          name: '分值',
          type: 'line',
          yAxisIndex: 1,
          data: scores,
          lineStyle: {
            color: '#9b59b6',
            width: 3
          },
          symbol: 'circle',
          symbolSize: 8,
          label: {
            show: true,
            formatter: '{c}分'
          }
        }]
      };
      
      this.questionAnalysisChart.setOption(option, true);
    },
    
    // 加载知识点分析
    async loadKnowledgeAnalysis() {
      this.loading.knowledgeAnalysis = true;
      try {
        const response = await this.$axios.get(`/teacher-dashboard/knowledge-analysis/${this.examId}`);
        
        if (response.data && response.data.success) {
          const data = response.data.data;
          this.knowledgeAnalysis = data.knowledge_points || [];
          this.knowledgeSummary = data.summary;
          this.weakestKnowledge = data.weakest_knowledge || [];
          this.strongestKnowledge = data.strongest_knowledge || [];
          this.knowledgeRecommendations = data.recommendations || [];
          this.knowledgeChartConfig = data.chart_config;
          
          // 渲染知识点分析图表
          this.$nextTick(() => {
            this.renderKnowledgeAnalysisChart();
          });
        } else {
          this.$message.error(response.data?.message || '获取知识点分析失败');
        }
      } catch (error) {
        console.error('获取知识点分析失败:', error);
        this.$message.error('获取知识点分析失败');
      } finally {
        this.loading.knowledgeAnalysis = false;
      }
    },
    
    // 渲染知识点分析图表
    renderKnowledgeAnalysisChart() {
      if (!this.$refs.knowledgeAnalysisChart || this.knowledgeAnalysis.length === 0) {
        return;
      }
      
      // 复用已有图表实例
      this.knowledgeAnalysisChart = getChartInstance(
        this.$refs.knowledgeAnalysisChart,
        this.knowledgeAnalysisChart
      );
      
      // 准备数据
      const knowledgeData = this.knowledgeAnalysis;
      const categories = knowledgeData.map(k => k.knowledge_name);
      const masteryRates = knowledgeData.map(k => k.avg_score_rate);
      const correctRates = knowledgeData.map(k => k.avg_correct_rate);
      
      const option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'cross',
            crossStyle: {
              color: '#999'
            }
          }
        },
        legend: {
          data: ['掌握率', '正确率']
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: [{
          type: 'category',
          data: categories,
          axisLabel: {
            interval: 0,
            rotate: 45
          }
        }],
        yAxis: [{
          type: 'value',
          name: '掌握率 (%)',
          min: 0,
          max: 100,
          axisLabel: {
            formatter: '{value}%'
          }
        }, {
          type: 'value',
          name: '正确率 (%)',
          min: 0,
          max: 100,
          axisLabel: {
            formatter: '{value}%'
          }
        }],
        series: [{
          name: '掌握率',
          type: 'bar',
          data: masteryRates,
          itemStyle: {
            color: function(params) {
              const rate = masteryRates[params.dataIndex];
              if (rate >= 85) return '#2ecc71';
              if (rate >= 70) return '#3498db';
              if (rate >= 60) return '#f39c12';
              return '#e74c3c';
            }
          },
          label: {
            show: true,
            position: 'top',
            formatter: '{c}%'
          }
        }, {
          name: '正确率',
          type: 'line',
          yAxisIndex: 1,
          data: correctRates,
          lineStyle: {
            color: '#9b59b6',
            width: 3
          },
          symbol: 'circle',
          symbolSize: 8,
          label: {
            show: true,
            formatter: '{c}%'
          }
        }]
      };
      
      this.knowledgeAnalysisChart.setOption(option, true);
    },
    
    // 查看学生答题详情
    async viewStudentAnswers(student) {
      this.studentAnswerDialog.visible = true;
      this.studentAnswerDialog.loading = true;
      this.studentAnswerDialog.title = `${student.student_name}的答题详情`;
      this.studentAnswerDialog.data = null;
      this.studentAnswerDialog.scoreModified = false;
      
      try {
        // 调用学生端接口获取答题详情
        const examRecordId = student.exam_record_id;
        if (!examRecordId) {
          this.$message.warning('该学生没有考试记录ID，无法查看答题详情');
          this.studentAnswerDialog.loading = false;
          return;
        }
        
        const response = await this.$axios.get(`/student-exam/exam-result/${examRecordId}`);
        
        if (response.data && response.data.success) {
          const data = response.data.data;
          // 为每个题目添加编辑状态
          if (data.question_results) {
            data.question_results.forEach(question => {
              question.editing = false;
              question.editingScore = question.student_score;
              question.original_score = question.original_score || question.student_score;
            });
          }
          this.studentAnswerDialog.data = data;
        } else {
          this.$message.error(response.data?.message || '获取学生答题详情失败');
        }
      } catch (error) {
        console.error('获取学生答题详情失败:', error);
        this.$message.error('获取学生答题详情失败');
      } finally {
        this.studentAnswerDialog.loading = false;
      }
    },
    
    // 开始编辑分数
    startEditScore(question, index) {
      if (!this.studentAnswerDialog.data.can_modify_score) {
        this.$message.warning('您没有权限修改分数');
        return;
      }
      
      // 设置编辑状态
      this.$set(this.studentAnswerDialog.data.question_results[index], 'editing', true);
      this.$set(this.studentAnswerDialog.data.question_results[index], 'editingScore', question.student_score);
    },
    
    // 验证分数
    validateScore(question, index) {
      if (question.editingScore < 0) {
        question.editingScore = 0;
      } else if (question.editingScore > question.score) {
        question.editingScore = question.score;
      }
    },
    
    // 保存单个题目分数
    async saveScore(question, index) {
      if (question.editingScore === undefined || question.editingScore === null) {
        this.$message.warning('请输入分数');
        return;
      }
      
      // 验证分数范围
      if (question.editingScore < 0 || question.editingScore > question.score) {
        this.$message.warning(`分数必须在0-${question.score}之间`);
        return;
      }
      
      try {
        const updateData = {
          exam_record_id: this.studentAnswerDialog.data.exam_record_id,
          score_updates: [{
            exam_answer_id: question.exam_answer_id,
            new_score: question.editingScore,
            reason: '单题修改'
          }]
        };
        
        const response = await this.$axios.post('/teacher-dashboard/update-question-score', updateData);
        
        if (response.data && response.data.success) {
          this.$message.success('分数修改成功');
          
          // 更新本地数据
          this.$set(this.studentAnswerDialog.data.question_results[index], 'student_score', parseFloat(question.editingScore));
          this.$set(this.studentAnswerDialog.data.question_results[index], 'editing', false);
          this.$set(this.studentAnswerDialog.data.question_results[index], 'is_score_modified', true);
          this.$set(this.studentAnswerDialog.data.question_results[index], 'score_modified_reason', '单题修改');
          this.$set(this.studentAnswerDialog.data.question_results[index], 'score_modified_by_name', this.$store.state.User.username);
          this.$set(this.studentAnswerDialog.data.question_results[index], 'score_modified_at', new Date().toISOString());
          
          // 重新计算正确状态
          const isCorrect = Math.abs(question.editingScore - question.score) < 0.01;
          this.$set(this.studentAnswerDialog.data.question_results[index], 'is_correct', isCorrect);
          
          // 使用后端返回的新总分
          if (response.data.data && response.data.data.total_score !== undefined) {
            this.studentAnswerDialog.data.total_score = parseFloat(response.data.data.total_score);
            
            // 重新计算得分率
            if (this.studentAnswerDialog.data.exam_total_score > 0) {
              this.studentAnswerDialog.data.score_percentage = Math.round(
                (this.studentAnswerDialog.data.total_score / this.studentAnswerDialog.data.exam_total_score) * 100
              );
            }
          } else {
            // 如果没有返回总分，则重新计算
            await this.recalculateExamStats();
          }
          
          this.studentAnswerDialog.scoreModified = true;
          
          // 重新计算统计信息
          await this.updateStatistics();
          
        } else {
          this.$message.error(response.data?.message || '分数修改失败');
        }
      } catch (error) {
        console.error('修改分数失败:', error);
        this.$message.error('修改分数失败');
      }
    },
    
    // 重新计算考试统计信息
    async recalculateExamStats() {
      if (!this.studentAnswerDialog.data || !this.studentAnswerDialog.data.question_results) {
        return;
      }
      
      // 重新计算总分
      let newTotalScore = 0;
      let correctCount = 0;
      
      this.studentAnswerDialog.data.question_results.forEach(q => {
        const score = parseFloat(q.student_score) || 0;
        newTotalScore += score;
        
        // 重新计算正确题目数
        if (Math.abs(score - q.score) < 0.01) {
          correctCount++;
        }
      });
      
      // 更新总分
      this.studentAnswerDialog.data.total_score = parseFloat(newTotalScore.toFixed(2));
      
      // 更新得分率
      if (this.studentAnswerDialog.data.exam_total_score > 0) {
        this.studentAnswerDialog.data.score_percentage = parseFloat(
          (this.studentAnswerDialog.data.total_score / this.studentAnswerDialog.data.exam_total_score * 100).toFixed(2)
        );
      }
      
      // 更新统计信息
      if (this.studentAnswerDialog.data.statistics) {
        this.studentAnswerDialog.data.statistics.total_student_score = this.studentAnswerDialog.data.total_score;
        this.studentAnswerDialog.data.statistics.correct_count = correctCount;
        this.studentAnswerDialog.data.statistics.incorrect_count = this.studentAnswerDialog.data.question_results.length - correctCount;
        
        // 重新计算正确率
        if (this.studentAnswerDialog.data.question_results.length > 0) {
          this.studentAnswerDialog.data.statistics.correct_rate = parseFloat(
            (correctCount / this.studentAnswerDialog.data.question_results.length * 100).toFixed(2)
          );
        }
        
        // 重新计算得分率
        if (this.studentAnswerDialog.data.exam_total_score > 0) {
          this.studentAnswerDialog.data.statistics.score_rate = parseFloat(
            (this.studentAnswerDialog.data.total_score / this.studentAnswerDialog.data.exam_total_score * 100).toFixed(2)
          );
        }
      }
    },
    
    // 更新统计信息
    async updateStatistics() {
      if (!this.studentAnswerDialog.data || !this.studentAnswerDialog.data.question_results) {
        return;
      }
      
      const totalQuestions = this.studentAnswerDialog.data.question_results.length;
      let correctCount = 0;
      let partiallyCorrectCount = 0;
      let totalStudentScore = 0;
      
      this.studentAnswerDialog.data.question_results.forEach(question => {
        const score = parseFloat(question.student_score) || 0;
        totalStudentScore += score;
        
        if (Math.abs(score - question.score) < 0.01) {
          correctCount++;
        } else if (score > 0) {
          partiallyCorrectCount++;
        }
      });
      
      // 更新统计信息
      this.studentAnswerDialog.data.statistics = {
        ...this.studentAnswerDialog.data.statistics,
        total_questions: totalQuestions,
        correct_count: correctCount,
        partially_correct_count: partiallyCorrectCount,
        incorrect_count: totalQuestions - correctCount - partiallyCorrectCount,
        total_student_score: parseFloat(totalStudentScore.toFixed(2)),
        correct_rate: totalQuestions > 0 ? parseFloat((correctCount / totalQuestions * 100).toFixed(2)) : 0,
        score_rate: this.studentAnswerDialog.data.exam_total_score > 0 ? 
          parseFloat((totalStudentScore / this.studentAnswerDialog.data.exam_total_score * 100).toFixed(2)) : 0
      };
    },
    
    // 批量修改分数提交后的回调
    async onBatchScoreUpdateSuccess(response) {
      if (response.data && response.data.success) {
        this.$message.success(`成功修改${response.data.data.modified_count}道题的分数`);
        
        // 关闭对话框
        this.batchScoreDialog.visible = false;
        
        // 使用后端返回的新总分
        if (response.data.data.total_score !== undefined) {
          this.studentAnswerDialog.data.total_score = parseFloat(response.data.data.total_score);
          
          // 重新计算得分率
          if (this.studentAnswerDialog.data.exam_total_score > 0) {
            this.studentAnswerDialog.data.score_percentage = Math.round(
              (this.studentAnswerDialog.data.total_score / this.studentAnswerDialog.data.exam_total_score) * 100
            );
          }
        }
        
        // 如果有返回修改的题目信息，更新对应题目的分数
        if (response.data.data.answers_updated) {
          response.data.data.answers_updated.forEach(updatedAnswer => {
            const questionIndex = this.studentAnswerDialog.data.question_results.findIndex(
              q => q.exam_answer_id === updatedAnswer.exam_answer_id
            );
            
            if (questionIndex !== -1) {
              this.$set(this.studentAnswerDialog.data.question_results[questionIndex], 'student_score', updatedAnswer.new_score);
              this.$set(this.studentAnswerDialog.data.question_results[questionIndex], 'is_correct', updatedAnswer.is_correct);
              this.$set(this.studentAnswerDialog.data.question_results[questionIndex], 'is_score_modified', true);
              this.$set(this.studentAnswerDialog.data.question_results[questionIndex], 'score_modified_reason', '批量修改');
              this.$set(this.studentAnswerDialog.data.question_results[questionIndex], 'score_modified_by_name', this.$store.state.User.username);
              this.$set(this.studentAnswerDialog.data.question_results[questionIndex], 'score_modified_at', new Date().toISOString());
            }
          });
        } else {
          // 如果没有返回详情，重新加载整个考试结果
          await this.reloadStudentAnswers();
        }
        
        this.studentAnswerDialog.scoreModified = true;
        
        // 重新计算统计信息
        await this.updateStatistics();
        
      } else {
        this.$message.error(response.data?.message || '批量修改分数失败');
      }
    },
    
    // 重新加载学生答题详情
    async reloadStudentAnswers() {
      try {
        const examRecordId = this.studentAnswerDialog.data.exam_record_id;
        const response = await this.$axios.get(`/student-exam/exam-result/${examRecordId}`);
        
        if (response.data && response.data.success) {
          const data = response.data.data;
          // 为每个题目添加编辑状态
          if (data.question_results) {
            data.question_results.forEach(question => {
              question.editing = false;
              question.editingScore = question.student_score;
            });
          }
          this.studentAnswerDialog.data = data;
        }
      } catch (error) {
        console.error('重新加载答题详情失败:', error);
        this.$message.error('重新加载答题详情失败');
      }
    },
    
    // 取消编辑
    cancelEditScore(question, index) {
      this.$set(this.studentAnswerDialog.data.question_results[index], 'editing', false);
    },
    
    // 打开批量修改分数对话框
    openBatchScoreDialog() {
      if (!this.studentAnswerDialog.data || !this.studentAnswerDialog.data.question_results) {
        this.$message.warning('没有答题数据');
        return;
      }
      
      this.batchScoreDialog.visible = true;
      this.batchScoreDialog.loading = false;
      
      // 初始化批量修改数据
      this.batchScoreDialog.scoreUpdates = this.studentAnswerDialog.data.question_results.map(question => ({
        exam_answer_id: question.exam_answer_id,
        order: question.order,
        content: question.content,
        score: question.score,
        original_score: question.original_score || question.student_score,
        new_score: question.student_score,
        reason: question.score_modified_reason || '',
        hasReason: !!question.score_modified_reason
      }));
      
      this.updateTotalScore();
    },
    
    // 更新总分
    updateTotalScore() {
        this.batchScoreDialog.newTotalScore = this.batchScoreDialog.scoreUpdates.reduce((sum, item) => {
            return sum + (parseFloat(item.new_score) || 0);
        }, 0).toFixed(2);
    },
    
    // 重置所有分数
    resetAllScores() {
      this.$confirm('确定重置所有分数为原始分数吗？', '提示', {
        type: 'warning'
      }).then(() => {
        this.batchScoreDialog.scoreUpdates.forEach(item => {
          item.new_score = item.original_score;
          item.reason = '';
          item.hasReason = false;
        });
        this.updateTotalScore();
        this.$message.success('已重置所有分数');
      }).catch(() => {});
    },
    
    // 应用所有修改
    applyScoreChanges() {
      this.batchScoreDialog.scoreUpdates.forEach(item => {
        if (item.new_score !== item.original_score && !item.hasReason) {
          item.reason = '批量修改';
          item.hasReason = true;
        }
      });
      this.updateTotalScore();
      this.$message.success('已应用所有修改');
    },
    
    // 提交批量修改
    async submitBatchScoreUpdate() {
      try {
        this.batchScoreDialog.submitting = true;
        
        // 只提交有变化的分数
        const scoreUpdates = this.batchScoreDialog.scoreUpdates
          .filter(item => Math.abs(parseFloat(item.new_score) - parseFloat(item.original_score)) > 0.01)
          .map(item => ({
            exam_answer_id: item.exam_answer_id,
            new_score: parseFloat(item.new_score),
            reason: item.reason || '批量修改'
          }));
        
        if (scoreUpdates.length === 0) {
          this.$message.warning('没有分数修改，无需提交');
          this.batchScoreDialog.submitting = false;
          return;
        }
        
        const updateData = {
          exam_record_id: this.studentAnswerDialog.data.exam_record_id,
          score_updates: scoreUpdates
        };
        
        const response = await this.$axios.post('/teacher-dashboard/update-question-score', updateData);
        
        // 使用统一的成功处理函数
        await this.onBatchScoreUpdateSuccess(response);
        
      } catch (error) {
        console.error('批量修改分数失败:', error);
        this.$message.error('批量修改分数失败');
      } finally {
        this.batchScoreDialog.submitting = false;
      }
    },
    
    // 关闭批量修改对话框
    closeBatchScoreDialog() {
      this.batchScoreDialog.visible = false;
      this.batchScoreDialog.scoreUpdates = [];
      this.batchScoreDialog.newTotalScore = 0;
    },
    
    // 确认批改
    async confirmGrading() {
      if (!this.studentAnswerDialog.data || !this.studentAnswerDialog.data.exam_record_id) {
        this.$message.warning('没有考试记录ID');
        return;
      }
      
      this.$confirm('确认批改后，考试状态将变为"已批改"，学生将能看到最终成绩。确定要确认批改吗？', '确认批改', {
        type: 'warning',
        confirmButtonText: '确认批改',
        cancelButtonText: '取消'
      }).then(async () => {
        this.studentAnswerDialog.isConfirming = true;
        
        try {
          const requestData = {
            exam_record_id: this.studentAnswerDialog.data.exam_record_id
          };
          
          const response = await this.$axios.post('/teacher-dashboard/confirm-grading', requestData);
          
          if (response.data && response.data.success) {
            this.$message.success('确认批改成功');
            
            // 更新本地状态
            this.studentAnswerDialog.data.status = response.data.data.status;
            this.studentAnswerDialog.data.status_display = response.data.data.status_display;
            
            // 关闭对话框
            this.studentAnswerDialog.visible = false;
            
            // 刷新学生成绩列表
            await this.loadStudentScores();
          } else {
            this.$message.error(response.data?.message || '确认批改失败');
          }
        } catch (error) {
          console.error('确认批改失败:', error);
          this.$message.error('确认批改失败');
        } finally {
          this.studentAnswerDialog.isConfirming = false;
        }
      }).catch(() => {
        // 用户取消
      });
    },
    
    // 查看题目详情
    async viewQuestionDetail(question) {
      this.questionDetailDialog.visible = true;
      this.questionDetailDialog.loading = true;
      
      try {
        this.questionDetailDialog.data = question;
      } catch (error) {
        console.error('获取题目详情失败:', error);
        this.$message.error('获取题目详情失败');
      } finally {
        this.questionDetailDialog.loading = false;
      }
    },
    
    // 查看做错学生
    viewWrongStudents(question) {
      this.wrongStudentsDialog.visible = true;
      this.wrongStudentsDialog.loading = true;
      this.wrongStudentsDialog.students = question.wrong_students?.sample || [];
      this.wrongStudentsDialog.total = question.wrong_students?.count || 0;
      
      // 模拟加载
      setTimeout(() => {
        this.wrongStudentsDialog.loading = false;
      }, 300);
    },
    
    // 标签页切换
    handleTabClick(tab) {
      switch (tab.name) {
        case 'studentScores':
          if (!this.studentScores.length && !this.loading.studentScores) {
            this.loadStudentScores();
          }
          break;
        case 'questionAnalysis':
          if (!this.questionAnalysis.length && !this.loading.questionAnalysis) {
            this.loadQuestionAnalysis();
          }
          break;
        case 'knowledgeAnalysis':
          if (!this.knowledgeAnalysis.length && !this.loading.knowledgeAnalysis) {
            this.loadKnowledgeAnalysis();
          }
          break;
      }
    },
    
    // 处理窗口大小变化（防抖，避免频繁重排导致卡顿）
    handleResize() {
      if (this.resizeTimer) {
        clearTimeout(this.resizeTimer);
      }
      this.resizeTimer = setTimeout(() => {
        if (this.scoreDistributionChart && !this.scoreDistributionChart.isDisposed()) {
          this.scoreDistributionChart.resize();
        }
        if (this.questionAnalysisChart && !this.questionAnalysisChart.isDisposed()) {
          this.questionAnalysisChart.resize();
        }
        if (this.knowledgeAnalysisChart && !this.knowledgeAnalysisChart.isDisposed()) {
          this.knowledgeAnalysisChart.resize();
        }
      }, 150);
    },
    
    // 分页大小变化
    handlePageSizeChange(size) {
      this.pagination.page_size = size;
      this.loadStudentScores();
    },
    
    // 页码变化
    handlePageChange(page) {
      this.pagination.current_page = page;
      this.loadStudentScores();
    },
    
    // 导出成绩单
    async exportScores() {
      this.exporting = true;
      try {
        const response = await this.$axios.get(`/teacher-dashboard/export-scores/${this.examId}`, {
          responseType: 'blob'
        });
        
        // 后端出错时返回的是 JSON，需要转成可读的错误提示
        if (response.data && response.data.type && response.data.type.indexOf('application/json') !== -1) {
          const text = await response.data.text();
          let message = '导出失败';
          try {
            const parsed = JSON.parse(text);
            message = parsed.detail || parsed.message || message;
          } catch (e) {
            message = text || message;
          }
          throw new Error(message);
        }
        
        // 创建下载链接
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', this.resolveExportFilename(response.headers));
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        this.$message.success('导出成功，文件已开始下载');
      } catch (error) {
        console.error('导出失败:', error);
        this.$message.error(`导出失败：${error.message || '请稍后重试'}`);
      } finally {
        this.exporting = false;
      }
    },
    
    // 从响应头解析导出文件名（后端已使用 RFC 5987 编码中文名）
    resolveExportFilename(headers = {}) {
      const disposition = headers['content-disposition'] || '';
      const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
      if (utf8Match) {
        try {
          return decodeURIComponent(utf8Match[1]);
        } catch (e) {
          return utf8Match[1];
        }
      }
      const normalMatch = /filename="?([^";]+)"?/i.exec(disposition);
      if (normalMatch) {
        return normalMatch[1];
      }
      return `${this.examInfo?.title || '成绩单'}_${new Date().getTime()}.xlsx`;
    },
    
    // 返回上一页
    goBack() {
      this.$router.go(-1);
    },
    
    // 渲染题目内容（处理LaTeX公式） - 使用学生端相同的渲染逻辑
    renderQuestionContent(question, isForAnswer = false) {
      if (!question) return '';
      
      let content = question.content || '';
      
      // 处理参数替换
      if (question.generated_parameters) {
        content = this.replaceParameters(content, question.generated_parameters);
      }
      
      // 渲染题目内容，处理LaTeX公式
      content = this.renderQuestionContentText(content);
      
      return content;
    },

    // 渲染题目内容文本
    renderQuestionContentText(content) {
      let result = content || '';
      
      // 处理填空
      result = result.replace(/_{6}/g, 
        '<span class="blank-highlight">__________</span>');
      
      // 处理换行
      result = result.replace(/\n/g, '<br>');
      
      // 处理LaTeX公式
      result = this.renderLatexInContentEnhanced(result);
      
      return result;
    },

    // 增强的LaTeX渲染 - 直接从学生端复制
    renderLatexInContentEnhanced(content) {
      if (!content || typeof content !== 'string') return content;
      
      try {
        // 保存原始的HTML实体
        const entities = {
          '&lt;': '<',
          '&gt;': '>',
          '&amp;': '&',
          '&quot;': '"',
          '&#39;': "'"
        };
        
        // 临时替换HTML实体
        const tempMarkers = {};
        Object.keys(entities).forEach(entity => {
          const marker = `__HTML_ENTITY_${Object.keys(tempMarkers).length}__`;
          tempMarkers[marker] = entities[entity];
          content = content.replace(new RegExp(entity, 'g'), marker);
        });
        
        // 处理LaTeX公式的模式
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
            // LaTeX环境 \[...\]
            regex: /\\\[([\s\S]*?)\\\]/g,
            displayMode: true
          },
          {
            // LaTeX行内公式 \(...\)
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
        ];
        
        let result = content;
        
        // 按顺序处理各种LaTeX模式
        patterns.forEach(({ regex, displayMode }) => {
          result = result.replace(regex, (match, formula) => {
            try {
              // 清理公式
              let cleanFormula = formula.trim();
              
              // 恢复临时替换的HTML实体
              Object.keys(tempMarkers).forEach(marker => {
                cleanFormula = cleanFormula.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
              });
              
              // 渲染LaTeX
              return katex.renderToString(cleanFormula, {
                throwOnError: false,
                displayMode: displayMode,
                fleqn: false,
                leqno: false,
                macros: {
                  "\\RR": "\\mathbb{R}",
                  "\\CC": "\\mathbb{C}",
                  "\\ZZ": "\\mathbb{Z}",
                  "\\QQ": "\\mathbb{Q}",
                  "\\NN": "\\mathbb{N}"
                }
              });
            } catch (error) {
              console.warn('LaTeX渲染失败:', formula.substring(0, 50) + '...', error);
              // 恢复原始公式
              Object.keys(tempMarkers).forEach(marker => {
                match = match.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
              });
              return this.wrapLatexError(match, error);
            }
          });
        });
        
        // 恢复临时替换的HTML实体
        Object.keys(tempMarkers).forEach(marker => {
          result = result.replace(new RegExp(marker, 'g'), tempMarkers[marker]);
        });
        
        return result;
        
      } catch (error) {
        console.error('处理LaTeX时发生全局错误:', error);
        return content;
      }
    },
    
    // LaTeX错误包装
    wrapLatexError(match, error) {
      return `<span class="latex-error" title="LaTeX渲染失败: ${error.message}">${match}</span>`;
    },
    
    // 转义正则表达式特殊字符
    escapeRegExp(string) {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    },
    
    // 替换参数
    replaceParameters(content, parameters) {
      let result = content;
      
      Object.keys(parameters).forEach(key => {
        const placeholder = `{{${key}}}`;
        const value = parameters[key];
        const regex = new RegExp(this.escapeRegExp(placeholder), 'g');
        result = result.replace(regex, 
          `<span class="param-highlight" data-param="${key}">${value}</span>`);
      });
      
      return result;
    },
    
    // 转义HTML
    escapeHtml(unsafe) {
      if (unsafe === null || unsafe === undefined) return '';
      return unsafe.toString()
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    },
    
    // 获取答案样式类
    getAnswerClass(question, index) {
      if (!question.student_answers || !question.student_answers[index]) {
        return 'answer-empty';
      }
      
      if (!question.correct_answers || index >= question.correct_answers.length) {
        return 'answer-unknown';
      }
      
      if (question.student_answers[index] === question.correct_answers[index]) {
        return 'answer-correct';
      } else {
        return 'answer-wrong';
      }
    },
    
    // 工具函数
    getStatusTagType(status) {
      const typeMap = {
        0: 'info',     // 草稿
        1: 'success',  // 已发布
        2: 'warning',  // 已结束
        3: 'success',  // 已批改
        4: 'warning'   // 超时交卷
      };
      return typeMap[status] || 'info';
    },
    
    getScoreRateColor(rate) {
      if (rate >= 85) return '#67C23A';
      if (rate >= 70) return '#409EFF';
      if (rate >= 60) return '#E6A23C';
      return '#F56C6C';
    },
    
    getCorrectRateColor(rate) {
      if (rate >= 85) return '#67C23A';
      if (rate >= 70) return '#409EFF';
      if (rate >= 50) return '#E6A23C';
      return '#F56C6C';
    },
    
    getDifficultyTagType(level) {
      const typeMap = {
        '非常难': 'danger',
        '较难': 'warning',
        '中等': 'info',
        '较易': 'success',
        '容易': 'success'
      };
      return typeMap[level] || 'info';
    },
    
    getMasteryTagType(level) {
      const typeMap = {
        '精通': 'success',
        '熟练': 'success',
        '良好': 'info',
        '一般': 'warning',
        '生疏': 'danger',
        '未掌握': 'danger'
      };
      return typeMap[level] || 'info';
    },
    
    getMasteryRateColor(rate) {
      if (rate >= 85) return '#67C23A';
      if (rate >= 70) return '#409EFF';
      if (rate >= 60) return '#f39c12';
      return '#F56C6C';
    },
    
    getPriorityTagType(priority) {
      const typeMap = {
        'high': 'danger',
        'medium': 'warning',
        'low': 'success'
      };
      return typeMap[priority] || 'info';
    },
    
    getScoreClass(answer) {
      if (answer.is_correct) {
        return 'score-correct';
      } else if (answer.student_score > 0) {
        return 'score-partial';
      } else {
        return 'score-wrong';
      }
    },
    
    calculateRank(index) {
      return (this.pagination.current_page - 1) * this.pagination.page_size + index + 1;
    },
    
    formatTime(time) {
      if (!time) return '未设置';
      return new Date(time).toLocaleString('zh-CN');
    },
    
    formatDateTime(time) {
      if (!time) return '未提交';
      return new Date(time).toLocaleString('zh-CN');
    }
  }
};
</script>

<style scoped>
/* 新增样式 */
.total-score-excellent {
  color: #67C23A;
  font-weight: bold;
}

.total-score-good {
  color: #409EFF;
  font-weight: bold;
}

.total-score-medium {
  color: #E6A23C;
  font-weight: bold;
}

.total-score-poor {
  color: #F56C6C;
  font-weight: bold;
}

.student-status {
  display: flex;
  align-items: center;
  margin-top: 8px;
}

.teacher-actions {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #ebeef5;
}

.action-buttons {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.score-compare {
  display: flex;
  gap: 15px;
  font-size: 13px;
  color: #606266;
}

.score-diff {
  color: #409EFF;
  font-weight: bold;
}

.student-score-section {
  display: flex;
  align-items: center;
  gap: 8px;
}

.score-label {
  color: #606266;
  font-size: 14px;
}

.student-score-display {
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  min-width: 40px;
  text-align: center;
  border: 1px solid transparent;
}

.student-score-display:hover {
  background-color: #f5f7fa;
  border-color: #dcdfe6;
}

.score-edit-section {
  display: flex;
  align-items: center;
  gap: 5px;
}

.score-modify-reason {
  font-size: 12px;
  color: #909399;
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 4px;
  padding: 4px 8px;
  background-color: #f8f9fa;
  border-radius: 4px;
  border-left: 3px solid #409EFF;
}

.modifier {
  font-style: italic;
  color: #909399;
}

/* 批量修改分数对话框样式 */
.batch-score-info {
  padding: 10px 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
  margin-bottom: 15px;
  border-left: 4px solid #409EFF;
}

.batch-score-info p {
  margin: 5px 0;
  color: #606266;
}

.batch-score-info strong {
  color: #303133;
  font-size: 18px;
}

.question-preview {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 150px;
}

.batch-score-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #ebeef5;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .teacher-actions {
    flex-direction: column;
  }
  
  .action-buttons {
    flex-wrap: wrap;
  }
  
  .score-compare {
    flex-direction: column;
    gap: 5px;
  }
  
  .student-score-section {
    flex-wrap: wrap;
  }
}
</style>

<!-- 添加现有的CSS样式 -->
<style scoped>
/* 原有的样式保持不变，这里只展示新增的部分 */
/* 由于原有CSS很长，我们只添加必要的样式 */
.exam-analysis-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

/* ... 其他现有样式 ... */
</style>

<style scoped>
.exam-analysis-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

/* 页面头部 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.header-actions {
  display: flex;
  gap: 10px;
}

/* 基本信息卡片 */
.exam-basic-info {
  margin-bottom: 20px;
}

.basic-info-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h3 {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.info-content {
  display: flex;
  justify-content: space-between;
  padding: 20px 0;
}

.left-section, .right-section {
  flex: 1;
  min-width: 300px;
}

.info-item {
  margin-bottom: 12px;
  display: flex;
  align-items: flex-start;
}

.info-item label {
  width: 100px;
  text-align: right;
  margin-right: 10px;
  color: #909399;
  font-weight: normal;
  line-height: 1.5;
}

.info-item .value {
  flex: 1;
  color: #303133;
  line-height: 1.5;
  word-break: break-word;
}

/* 时间剩余 */
.time-remaining {
  margin-top: 20px;
  padding: 10px 15px;
  background: #f0f9ff;
  border-radius: 4px;
  display: flex;
  align-items: center;
  border-left: 4px solid #409EFF;
}

.time-remaining i {
  margin-right: 10px;
  color: #409EFF;
  font-size: 16px;
}

.remaining-text {
  color: #409EFF;
  font-weight: 500;
}

.ended-text {
  color: #F56C6C;
  font-weight: 500;
}

/* 统计概览 */
.stats-overview {
  margin-top: 20px;
}

.stat-card {
  border: none;
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1) !important;
}

.stat-content {
  text-align: center;
  padding: 20px 0;
}

.stat-number {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 8px;
  line-height: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

/* 标签页内容 */
.tab-content-card {
  margin-top: 20px;
}

/* 加载状态 */
.loading-container,
.table-loading {
  padding: 20px;
  background: white;
  border-radius: 8px;
}

.dialog-loading {
  padding: 20px 0;
}

/* 成绩统计 */
.score-stats {
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
  margin-bottom: 20px;
}

.score-stat-item {
  text-align: center;
}

.score-stat-item .stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.score-stat-item .stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

/* 图表区域 */
.chart-section {
  margin: 20px 0;
  padding: 20px;
  background: white;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.chart-section h4 {
  margin: 0 0 15px 0;
  color: #303133;
  font-size: 16px;
  font-weight: 600;
}

/* 分页 */
.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

/* 难度高亮 */
.difficulty-highlights {
  margin-bottom: 20px;
}

.highlight-card {
  border: none;
  transition: all 0.3s ease;
}

.highlight-card.hardest {
  border-left: 4px solid #F56C6C;
}

.highlight-card.easiest {
  border-left: 4px solid #67C23A;
}

.highlight-header {
  display: flex;
  align-items: center;
  color: #303133;
  font-weight: 500;
}

.highlight-header i {
  margin-right: 8px;
  font-size: 16px;
}

.highlight-content {
  padding: 10px 0;
}

.question-info {
  margin-bottom: 10px;
}

.question-order {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 5px;
  color: #303133;
}

.difficulty-stats {
  display: flex;
  gap: 20px;
}

.difficulty-stats .stat-item {
  display: flex;
  align-items: center;
}

.difficulty-stats .label {
  color: #909399;
  margin-right: 5px;
}

.difficulty-stats .value {
  color: #303133;
  font-weight: 500;
}

.empty-hint {
  padding: 20px 0;
  text-align: center;
  color: #909399;
}

/* 表格单元格样式 */
.student-info {
  display: flex;
  flex-direction: column;
}

.student-name {
  font-weight: 500;
  color: #303133;
}

.student-account {
  font-size: 12px;
  color: #909399;
}

.score-value {
  font-weight: bold;
  color: #303133;
}

.correct-rate-cell {
  display: flex;
  align-items: center;
}

.question-content-cell {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.content-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-height: 1.4;
  max-height: 60px; /* 根据行高和行数调整 */
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%; /* 添加宽度保证布局 */
}

.knowledge-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.answer-stats {
  display: flex;
  gap: 20px;
}

.correct-count,
.incorrect-count {
  display: flex;
  align-items: center;
  gap: 5px;
}

.wrong-score {
  color: #F56C6C;
  font-weight: 500;
}

.related-questions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

/* 知识点分析 */
.knowledge-stats {
  margin-bottom: 20px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
}

.knowledge-stat-item {
  text-align: center;
  padding: 10px;
}

.knowledge-stat-item .stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.knowledge-stat-item .stat-value {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

/* 学习建议 */
.recommendations {
  margin-bottom: 30px;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.recommendations h4 {
  margin: 0 0 15px 0;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.recommendation-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.recommendation-item {
  padding: 15px;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  transition: all 0.3s ease;
}

.recommendation-item.high {
  border-left: 4px solid #F56C6C;
  background: #fef0f0;
}

.recommendation-item.medium {
  border-left: 4px solid #E6A23C;
  background: #fdf6ec;
}

.recommendation-item.low {
  border-left: 4px solid #67C23A;
  background: #f0f9eb;
}

.rec-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.rec-header .title {
  font-weight: 500;
  color: #303133;
}

.rec-content {
  color: #606266;
  line-height: 1.5;
  margin-bottom: 10px;
}

.rec-details {
  padding: 10px;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 4px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  padding: 5px 0;
  border-bottom: 1px solid #f0f0f0;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-item .knowledge {
  color: #303133;
  font-weight: 500;
}

.detail-item .rate {
  color: #606266;
}

/* 知识点区块 */
.knowledge-section {
  margin-bottom: 30px;
}

.knowledge-section h4 {
  margin: 0 0 15px 0;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.knowledge-table {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
}

.knowledge-table::before {
  content: none;
}

/* 对话框 */
.more-hint {
  margin-top: 10px;
  text-align: center;
  color: #909399;
  font-size: 12px;
}

/* 学生答题详情对话框 */
.student-answer-dialog .el-dialog__body {
  padding: 0;
}

.student-answer-detail {
  max-height: 70vh;
  overflow-y: auto;
  padding: 20px;
}

.student-header {
  padding-bottom: 20px;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 20px;
}

.student-info h3 {
  margin: 0 0 10px 0;
  color: #303133;
}

.student-details {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-bottom: 20px;
  color: #606266;
  font-size: 14px;
}

.student-details span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.answer-questions h3 {
  margin: 0 0 20px 0;
  color: #303133;
  font-size: 18px;
}

.answer-question-item {
  padding: 20px;
  margin-bottom: 20px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fff;
  transition: all 0.3s ease;
}

.answer-question-item:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.answer-question-item.question-incorrect {
  border-left: 4px solid #F56C6C;
  background-color: #fef0f0;
}

.answer-question-item.question-incorrect .question-header {
  border-bottom-color: #fde2e2;
}

.question-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
  flex-wrap: wrap;
}

.question-order {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}

.question-score {
  color: #606266;
  font-size: 14px;
}

.student-score {
  font-weight: 500;
  font-size: 14px;
  padding: 4px 8px;
  border-radius: 4px;
}

.score-correct {
  background: #f0f9eb;
  color: #67C23A;
}

.score-partial {
  background: #fdf6ec;
  color: #E6A23C;
}

.score-wrong {
  background: #fef0f0;
  color: #F56C6C;
}

.question-content-section {
  margin-bottom: 20px;
}

.question-content-section h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 15px;
}

.question-content {
  padding: 15px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  line-height: 1.6;
  color: #303133;
  font-size: 15px;
  margin-bottom: 10px;
}

.knowledge-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.knowledge-label {
  font-size: 14px;
  color: #606266;
}

.student-answer-section,
.correct-answer-section,
.question-remark {
  margin-bottom: 20px;
}

.student-answer-section h4,
.correct-answer-section h4,
.question-remark h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 15px;
}

.student-answers,
.correct-answers {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.answer-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: white;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  font-size: 14px;
}

.answer-index {
  font-weight: 500;
  color: #303133;
  min-width: 60px;
}

.answer-value {
  flex: 1;
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid #e0e0e0;
  background: #f8f9fa;
  margin-left: 8px;
}

.answer-value.correct {
  background: #f0f9eb;
  border-color: #c2e7b0;
  color: #67C23A;
  font-weight: 500;
}

.answer-correct .answer-value {
  background: #f0f9eb;
  border-color: #c2e7b0;
  color: #67C23A;
  font-weight: 500;
}

.answer-wrong .answer-value {
  background: #fef0f0;
  border-color: #fbc4c4;
  color: #F56C6C;
  font-weight: 500;
}

.answer-empty .answer-value {
  background: #f8f9fa;
  border-color: #e0e0e0;
  color: #909399;
  font-style: italic;
}

.answer-unknown .answer-value {
  background: #fdf6ec;
  border-color: #faecd8;
  color: #E6A23C;
}

.question-remark p {
  margin: 0;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  color: #606266;
  line-height: 1.6;
}

/* 题目详情对话框 */
.question-detail {
  max-height: 70vh;
  overflow-y: auto;
  padding: 0 20px;
}

.question-info h3 {
  margin: 0 0 10px 0;
  color: #303133;
}

.question-meta {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid #ebeef5;
  flex-wrap: wrap;
}

.question-meta span {
  font-size: 14px;
  color: #606266;
}

.question-detail h4 {
  margin: 20px 0 10px 0;
  color: #303133;
  font-size: 16px;
}

/* .content-text {
  padding: 15px;
  background: #f8f9fa;
  border-radius: 4px;
  line-height: 1.6;
  color: #303133;
  border: 1px solid #ebeef5;
  font-size: 15px;
} */

.knowledge-points {
  margin-top: 20px;
}

.knowledge-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 10px;
}

.correct-answers {
  margin-top: 20px;
}

.answers {
  padding: 15px;
  background: #f0f9f4;
  border-radius: 4px;
  border: 1px solid #e1f3d8;
}

.answer-item {
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  font-size: 14px;
}

.answer-index {
  font-weight: 500;
  color: #303133;
  min-width: 60px;
}

.answer-value {
  color: #67C23A;
  font-weight: 500;
  background: #ffffff;
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid #c2e7b0;
}

.question-stats {
  margin-top: 20px;
}

.stat-item {
  text-align: center;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 5px;
}

.stat-value {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .header-actions {
    width: 100%;
    justify-content: flex-start;
  }
  
  .info-content {
    flex-direction: column;
  }
  
  .left-section, .right-section {
    min-width: 100%;
  }
  
  .stats-overview .el-col {
    margin-bottom: 15px;
  }
  
  .score-stats .el-col,
  .knowledge-stats .el-col {
    margin-bottom: 15px;
  }
  
  .student-details {
    flex-direction: column;
    gap: 5px;
  }
  
  .answer-question {
    flex-wrap: wrap;
  }
  
  .question-meta {
    flex-wrap: wrap;
  }
  
  .question-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .student-answer-dialog {
    width: 95% !important;
  }
}
</style>

<!-- 添加LaTeX相关样式 -->
<style>
/* 空白高亮 */
.blank-highlight {
  display: inline-block;
  min-width: 40px;
  height: 20px;
  line-height: 20px;
  text-align: center;
  background: #3498db;
  color: white;
  border-radius: 4px;
  margin: 0 3px;
  padding: 0 6px;
  font-weight: bold;
  vertical-align: middle;
  font-size: 0.9em;
}

/* LaTeX错误样式 */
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
}

.latex-error:hover {
  background-color: #fde2e2;
}


.student-answer-dialog .el-dialog__body {
  padding: 0;
}

.student-answer-detail {
  max-height: 70vh;
  overflow-y: auto;
  padding: 20px;
}

.student-header {
  padding-bottom: 20px;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 20px;
}

.student-info h3 {
  margin: 0 0 10px 0;
  color: #303133;
}

.student-details {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-bottom: 20px;
  color: #606266;
  font-size: 14px;
}

.student-details span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.answer-questions h3 {
  margin: 0 0 20px 0;
  color: #303133;
  font-size: 18px;
}

.answer-question-item {
  padding: 20px;
  margin-bottom: 20px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fff;
  transition: all 0.3s ease;
}

.answer-question-item:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.answer-question-item.question-incorrect {
  border-left: 4px solid #F56C6C;
  background-color: #fef0f0;
}

.answer-question-item.question-incorrect .question-header {
  border-bottom-color: #fde2e2;
}

.question-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
  flex-wrap: wrap;
}

.question-order {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}

.question-score {
  color: #606266;
  font-size: 14px;
}

.student-score {
  font-weight: 500;
  font-size: 14px;
  padding: 4px 8px;
  border-radius: 4px;
}

.score-correct {
  background: #f0f9eb;
  color: #67C23A;
}

.score-partial {
  background: #fdf6ec;
  color: #E6A23C;
}

.score-wrong {
  background: #fef0f0;
  color: #F56C6C;
}

.knowledge-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.knowledge-label {
  font-size: 14px;
  color: #606266;
}

.student-answer-section,
.correct-answer-section,
.question-remark {
  margin-bottom: 20px;
}

.student-answer-section h4,
.correct-answer-section h4,
.question-remark h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 15px;
}

.student-answers,
.correct-answers {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.answer-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: white;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  font-size: 14px;
}

.answer-index {
  font-weight: 500;
  color: #303133;
  min-width: 60px;
}

.answer-value {
  flex: 1;
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid #e0e0e0;
  background: #f8f9fa;
  margin-left: 8px;
  word-break: break-word;
}

.answer-value.correct {
  background: #f0f9eb;
  border-color: #c2e7b0;
  color: #67C23A;
  font-weight: 500;
}

.answer-correct .answer-value {
  background: #f0f9eb;
  border-color: #c2e7b0;
  color: #67C23A;
  font-weight: 500;
}

.answer-wrong .answer-value {
  background: #fef0f0;
  border-color: #fbc4c4;
  color: #F56C6C;
  font-weight: 500;
}

.answer-empty .answer-value {
  background: #f8f9fa;
  border-color: #e0e0e0;
  color: #909399;
  font-style: italic;
}

.answer-unknown .answer-value {
  background: #fdf6ec;
  border-color: #faecd8;
  color: #E6A23C;
}

.question-remark p {
  margin: 0;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  color: #606266;
  line-height: 1.6;
}

/* 题目详情对话框 */
.question-detail {
  max-height: 70vh;
  overflow-y: auto;
  padding: 0 20px;
}

.question-info h3 {
  margin: 0 0 10px 0;
  color: #303133;
}

.question-meta {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid #ebeef5;
  flex-wrap: wrap;
}

.question-meta span {
  font-size: 14px;
  color: #606266;
}

.question-detail h4 {
  margin: 20px 0 10px 0;
  color: #303133;
  font-size: 16px;
}

.knowledge-points {
  margin-top: 20px;
}

.knowledge-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 10px;
}

.correct-answers {
  margin-top: 20px;
}

.answers {
  padding: 15px;
  background: #f0f9f4;
  border-radius: 4px;
  border: 1px solid #e1f3d8;
}

.answer-item {
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  font-size: 14px;
}

.answer-index {
  font-weight: 500;
  color: #303133;
  min-width: 60px;
}

.answer-value {
  color: #67C23A;
  font-weight: 500;
  background: #ffffff;
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid #c2e7b0;
  word-break: break-word;
}

.question-stats {
  margin-top: 20px;
}

.stat-item {
  text-align: center;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 5px;
}

.stat-value {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .header-actions {
    width: 100%;
    justify-content: flex-start;
  }
  
  .info-content {
    flex-direction: column;
  }
  
  .left-section, .right-section {
    min-width: 100%;
  }
  
  .stats-overview .el-col {
    margin-bottom: 15px;
  }
  
  .score-stats .el-col,
  .knowledge-stats .el-col {
    margin-bottom: 15px;
  }
  
  .student-details {
    flex-direction: column;
    gap: 5px;
  }
  
  .answer-question {
    flex-wrap: wrap;
  }
  
  .question-meta {
    flex-wrap: wrap;
  }
  
  .question-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .student-answer-dialog {
    width: 95% !important;
  }
}
</style>

<!-- 添加LaTeX相关样式 -->
<style>
/* 空白高亮 */
.blank-highlight {
  display: inline-block;
  min-width: 40px;
  height: 20px;
  line-height: 20px;
  text-align: center;
  background: #3498db;
  color: white;
  border-radius: 4px;
  margin: 0 3px;
  padding: 0 6px;
  font-weight: bold;
  vertical-align: middle;
  font-size: 0.9em;
}

/* LaTeX错误样式 */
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
}

.latex-error:hover {
  background-color: #fde2e2;
}

/* 参数高亮 */
.param-highlight {
  display: inline-block;
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  margin: 0 2px;
  font-weight: bold;
  font-size: 0.9em;
  box-shadow: 0 1px 3px rgba(243, 156, 18, 0.3);
  vertical-align: middle;
}

/* KaTeX样式覆盖 */
.katex {
  font-size: 1.1em !important;
}

.katex-display {
  overflow: auto hidden;
  padding: 10px 0;
}

.katex-display > .katex {
  white-space: nowrap;
}
</style>