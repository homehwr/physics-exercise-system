<template>
  <div class="refraction-experiment">
    <div class="main-content">
      <!-- 左侧：数据输入和猜想区域 -->
      <div class="left-panel">
        <!-- 数据输入区域 -->
        <div class="data-input-section">
          <h2><i class="el-icon-edit"></i> 实验数据输入</h2>
          
          <div class="data-controls">
            <el-button-group>
              <el-button type="primary" size="small" @click="addDataRow">
                <i class="el-icon-circle-plus-outline"></i> 添加数据
              </el-button>
              <el-button type="success" size="small" @click="loadSampleData">
                <i class="el-icon-download"></i> 加载示例
              </el-button>
              <el-button type="danger" size="small" @click="clearAllData">
                <i class="el-icon-delete"></i> 清空
              </el-button>
            </el-button-group>
            
            <div class="data-info">
              <el-tag type="info" class="data-count-tag">
                <i class="el-icon-collection"></i> 数据组数: {{ dataRows.length }}
              </el-tag>
            </div>
          </div>

          <!-- 数据表格 -->
          <div class="data-table-container">
            <el-table 
              :data="dataRows" 
              border 
              style="width: 100%"
              class="data-table"
              :row-class-name="tableRowClassName"
              size="medium"
            >
              <el-table-column 
                label="序号" 
                type="index" 
                width="80" 
                align="center"
              >
              </el-table-column>
              
              <el-table-column label="入射角 θ₁ (°)" align="center">
                <template slot-scope="scope">
                  <el-input-number
                    v-model="scope.row.theta1"
                    :min="0"
                    :max="90"
                    :step="1"
                    :precision="1"
                    size="large"
                    controls-position="right"
                    @change="handleDataChange"
                    placeholder="输入θ₁"
                    class="angle-input"
                  ></el-input-number>
                </template>
              </el-table-column>
              
              <el-table-column label="折射角 θ₂ (°)" align="center">
                <template slot-scope="scope">
                  <el-input-number
                    v-model="scope.row.theta2"
                    :min="0"
                    :max="90"
                    :step="1"
                    :precision="1"
                    size="large"
                    controls-position="right"
                    @change="handleDataChange"
                    placeholder="输入θ₂"
                    class="angle-input"
                  ></el-input-number>
                </template>
              </el-table-column>
              
              <el-table-column label="操作" width="80" align="center">
                <template slot-scope="scope">
                  <el-tooltip content="删除此行" placement="top">
                    <el-button
                      type="danger"
                      icon="el-icon-delete"
                      circle
                      size="mini"
                      @click="deleteDataRow(scope.$index)"
                      :disabled="dataRows.length <= 2"
                    ></el-button>
                  </el-tooltip>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>

        <!-- 猜想验证区域 -->
        <div class="hypothesis-section">
          <h2><i class="el-icon-lightbulb"></i> 提出猜想并验证</h2>
          <p class="section-description">选择猜想的数学关系，系统将自动绘制图表并计算线性度：</p>
          
          <div class="hypothesis-buttons">
            <el-button 
              v-for="hypothesis in hypotheses" 
              :key="hypothesis.id"
              :type="currentHypothesisId === hypothesis.id ? 'primary' : 'default'"
              :class="{ 'active-hypothesis': currentHypothesisId === hypothesis.id }"
              @click="verifyHypothesis(hypothesis.id)"
              class="hypothesis-btn"
              size="medium"
            >
              <div class="btn-content">
                <i :class="hypothesis.icon"></i>
                <span class="btn-text">{{ hypothesis.text }}</span>
                <span class="btn-formula">{{ hypothesis.formula }}</span>
              </div>
            </el-button>
          </div>
          
          <div class="exploration-tips">
            <p><i class="el-icon-question"></i> 探究提示：</p>
            <p>1. 线性度(R²)越接近1，表示正比关系越好</p>
            <p>2. 截距越接近0，表示比例关系越纯粹</p>
            <p>3. 尝试找出线性度最高、截距最接近0的关系</p>
          </div>
        </div>
      </div>

      <!-- 右侧：图表和结果区域 -->
      <div class="right-panel">
        <!-- 图表区域 -->
        <div class="chart-section">
          <h2><i class="el-icon-data-analysis"></i> 数据可视化与分析</h2>
          
          <!-- 图表控制区域 -->
          <div class="chart-controls">
            <div class="chart-display-controls">
              <span class="control-label">显示控制:</span>
              <el-button-group>
                <el-tooltip content="显示/隐藏原始数据点" placement="top">
                  <el-button 
                    size="large" 
                    :type="showRawData ? 'primary' : 'default'"
                    @click="toggleRawData"
                    circle
                  >
                    <i class="el-icon-s-data"></i>
                  </el-button>
                </el-tooltip>
                <el-tooltip content="显示/隐藏拟合直线" placement="top">
                  <el-button 
                    size="large" 
                    :type="showRegressionLine ? 'primary' : 'default'"
                    @click="toggleRegressionLine"
                    circle
                  >
                    <i class="el-icon-s-marketing"></i>
                  </el-button>
                </el-tooltip>
              </el-button-group>
            </div>
            
            <div class="chart-type-info">
              <el-tag 
                :type="getCorrelationColor(currentR2)" 
                class="r2-tag"
              >
                <i class="el-icon-s-claim"></i> 线性度: R² = {{ currentR2.toFixed(4) }}
              </el-tag>
            </div>
          </div>
          
          <!-- 图表容器 -->
          <div class="chart-container">
            <div v-if="validDataRows.length < 2" class="no-data-mask">
              <div class="no-data-placeholder">
                <i class="el-icon-s-marketing"></i>
                <p>请输入至少2组有效数据以显示图表</p>
                <p class="hint">有效数据：θ₁和θ₂都应为0-90°之间的数值</p>
              </div>
            </div>
            <canvas ref="chartCanvas" id="scatterChart"></canvas>
          </div>
          
          <!-- 线性拟合结果区域 -->
          <div class="linear-regression-result" v-if="currentHypothesis && validDataRows.length >= 2">
            <h3><i class="el-icon-s-order"></i> 拟合结果分析</h3>
            
            <div class="regression-params">
              <el-row :gutter="20">
                <!-- 线性度 R² 放在左边 -->
                <el-col :span="12">
                  <div class="param-item">
                    <span class="param-label">线性度 R²:</span>
                    <span class="param-value" :class="getR2Class(currentR2)">
                      {{ currentR2.toFixed(6) }}
                    </span>
                    <div class="param-hint">越接近1越好</div>
                  </div>
                </el-col>
                <!-- 截距 b 放在右边 -->
                <el-col :span="12">
                  <div class="param-item">
                    <span class="param-label">截距 b:</span>
                    <span class="param-value" :class="getInterceptClass(intercept)">{{ intercept.toFixed(6) }}</span>
                    <div class="param-hint">越接近0越好</div>
                  </div>
                </el-col>
              </el-row>
            </div>
            
            <!-- 线性度评估 -->
            <div class="linearity-assessment">
              <h4><i class="el-icon-s-data"></i> 线性度评估</h4>
              <div class="rating-bar">
                <div 
                  class="rating-fill" 
                  :style="{ width: getRatingBarWidth() + '%' }"
                  :class="getR2Class(currentR2)"
                ></div>
              </div>
              <div class="rating-labels">
                <span>0.0 (无线性)</span>
                <span>0.5 (弱线性)</span>
                <span>0.8 (中等线性)</span>
                <span>0.95 (强线性)</span>
                <span>1.0 (完美线性)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import Chart from 'chart.js/auto';

export default {
  name: 'RefractionExperiment',
  
  created() {
    document.title = "光的折射定律探究实验";
  },
  
  data() {
    return {
      // 实验数据 - 初始为空
      dataRows: [
        { theta1: null, theta2: null },
        { theta1: null, theta2: null }
      ],
      
      // 可验证的猜想（按老师要求保留5个，且cos放在tan前面）
      hypotheses: [
        { 
          id: 'theta1_theta2', 
          text: 'θ₁ vs θ₂', 
          formula: 'θ₁ - θ₂',
          xLabel: 'θ₂ (°)',
          yLabel: 'θ₁ (°)',
          icon: 'el-icon-s-data',
          getX: (t1, t2) => t2,  // 横坐标
          getY: (t1, t2) => t1   // 纵坐标
        },
        { 
          id: 'theta1_theta2_squared', 
          text: 'θ₁ vs θ₂²', 
          formula: 'θ₁ - θ₂²',
          xLabel: 'θ₂²',
          yLabel: 'θ₁ (°)',
          icon: 'el-icon-s-operation',
          getX: (t1, t2) => Math.pow(t2, 2),
          getY: (t1, t2) => t1
        },
        { 
          id: 'sin_theta1_sin_theta2', 
          text: 'sinθ₁ vs sinθ₂', 
          formula: 'sinθ₁ - sinθ₂',
          xLabel: 'sinθ₂',
          yLabel: 'sinθ₁',
          icon: 'el-icon-s-opportunity',
          getX: (t1, t2) => Math.sin(t2 * Math.PI / 180),
          getY: (t1, t2) => Math.sin(t1 * Math.PI / 180)
        },
        // cos放在tan前面
        { 
          id: 'cos_theta1_cos_theta2', 
          text: 'cosθ₁ vs cosθ₂', 
          formula: 'cosθ₁ - cosθ₂',
          xLabel: 'cosθ₂',
          yLabel: 'cosθ₁',
          icon: 'el-icon-s-release',
          getX: (t1, t2) => Math.cos(t2 * Math.PI / 180),
          getY: (t1, t2) => Math.cos(t1 * Math.PI / 180)
        },
        { 
          id: 'tan_theta1_tan_theta2', 
          text: 'tanθ₁ vs tanθ₂', 
          formula: 'tanθ₁ - tanθ₂',
          xLabel: 'tanθ₂',
          yLabel: 'tanθ₁',
          icon: 'el-icon-s-flag',
          getX: (t1, t2) => Math.tan(t2 * Math.PI / 180),
          getY: (t1, t2) => Math.tan(t1 * Math.PI / 180)
        }
      ],
      
      // 当前选中的猜想
      currentHypothesisId: 'theta1_theta2',
      
      // 图表相关
      chart: null,
      showRawData: true,
      showRegressionLine: true,
      
      // 回归分析结果
      slope: 0,
      intercept: 0,
      currentR2: 0,
      regressionEquation: 'y = 0.0000x + 0.0000'
    };
  },
  
  computed: {
    // 当前猜想的详细信息
    currentHypothesis() {
      return this.hypotheses.find(h => h.id === this.currentHypothesisId);
    },
    
    // 获取有效数据
    validDataRows() {
      return this.dataRows.filter(row => 
        row.theta1 !== null && 
        row.theta2 !== null &&
        !isNaN(row.theta1) && 
        !isNaN(row.theta2) &&
        row.theta1 >= 0 && row.theta1 <= 90 &&
        row.theta2 >= 0 && row.theta2 <= 90
      );
    },
    
    // 获取当前数据集的X和Y值
    currentDataset() {
      if (!this.currentHypothesis) return { x: [], y: [] };
      
      const xValues = [];
      const yValues = [];
      
      this.validDataRows.forEach(row => {
        const t1 = parseFloat(row.theta1);
        const t2 = parseFloat(row.theta2);
        
        if (!isNaN(t1) && !isNaN(t2)) {
          xValues.push(this.currentHypothesis.getX(t1, t2));
          yValues.push(this.currentHypothesis.getY(t1, t2));
        }
      });
      
      return { x: xValues, y: yValues };
    }
  },
  
  mounted() {
    this.initChart();
    // 初始化后立即更新图表
    this.updateChart();
  },
  
  methods: {
    // 初始化图表
    initChart() {
      const ctx = this.$refs.chartCanvas;
      if (!ctx) return;
      
      // 如果图表已存在，先销毁
      if (this.chart) {
        this.chart.destroy();
      }
      
      this.chart = new Chart(ctx, {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: '实验数据点',
              data: [],
              backgroundColor: 'rgba(54, 162, 235, 0.8)',
              borderColor: 'rgba(54, 162, 235, 1)',
              borderWidth: 1,
              pointRadius: 6,
              pointHoverRadius: 8
            },
            {
              label: '线性拟合',
              data: [],
              type: 'line',
              fill: false,
              borderColor: 'rgba(255, 99, 132, 1)',
              borderWidth: 2,
              pointRadius: 0,
              tension: 0
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
            },
            tooltip: {
              callbacks: {
                label: (context) => {
                  const point = context.raw;
                  return `(${point.x.toFixed(4)}, ${point.y.toFixed(4)})`;
                }
              }
            }
          },
          scales: {
            x: {
              title: {
                display: true,
                text: 'X',
                font: {
                  size: 14,
                  weight: 'bold'
                }
              },
              grid: {
                color: 'rgba(0, 0, 0, 0.1)'
              }
            },
            y: {
              title: {
                display: true,
                text: 'Y',
                font: {
                  size: 14,
                  weight: 'bold'
                }
              },
              grid: {
                color: 'rgba(0, 0, 0, 0.1)'
              }
            }
          }
        }
      });
    },
    
    // 更新图表数据
    updateChart() {
      if (!this.chart || !this.currentHypothesis) return;
      
      const dataset = this.currentDataset;
      const { x, y } = dataset;
      
      if (x.length < 2) {
        // 清空图表数据
        this.chart.data.datasets[0].data = [];
        this.chart.data.datasets[1].data = [];
        
        // 重置回归结果
        this.slope = 0;
        this.intercept = 0;
        this.currentR2 = 0;
        this.regressionEquation = 'y = 0.0000x + 0.0000';
        
        this.chart.update();
        return;
      }
      
      // 更新横纵坐标轴标签
      this.chart.options.scales.x.title.text = this.currentHypothesis.xLabel;
      this.chart.options.scales.y.title.text = this.currentHypothesis.yLabel;
      
      // 计算线性回归
      const regression = this.calculateLinearRegression(x, y);
      this.slope = regression.slope;
      this.intercept = regression.intercept;
      this.currentR2 = regression.r2;
      
      // 确保R²值在0-1之间
      if (this.currentR2 < 0) this.currentR2 = 0;
      if (this.currentR2 > 1) this.currentR2 = 1;
      
      // 更新回归方程显示
      const interceptSign = this.intercept >= 0 ? '+' : '-';
      const interceptAbs = Math.abs(this.intercept).toFixed(6);
      this.regressionEquation = `y = ${regression.slope.toFixed(6)}x ${interceptSign} ${interceptAbs}`;
      
      // 更新散点图数据
      const scatterData = x.map((xi, index) => ({
        x: xi,
        y: y[index]
      }));
      
      this.chart.data.datasets[0].data = scatterData;
      this.chart.data.datasets[0].label = '实验数据点';
      this.chart.data.datasets[0].hidden = !this.showRawData;
      
      // 更新拟合直线数据
      const minX = Math.min(...x);
      const maxX = Math.max(...x);
      const padding = (maxX - minX) * 0.1; // 10%的边距
      
      const lineData = [
        { x: minX - padding, y: regression.slope * (minX - padding) + regression.intercept },
        { x: maxX + padding, y: regression.slope * (maxX + padding) + regression.intercept }
      ];
      
      this.chart.data.datasets[1].data = lineData;
      this.chart.data.datasets[1].label = `线性拟合: ${this.regressionEquation}`;
      this.chart.data.datasets[1].hidden = !this.showRegressionLine;
      
      this.chart.update();
    },
    
    // 计算线性回归
    calculateLinearRegression(x, y) {
      const n = x.length;
      
      if (n < 2) {
        return { slope: 0, intercept: 0, r2: 0 };
      }
      
      // 计算均值
      const xMean = x.reduce((a, b) => a + b, 0) / n;
      const yMean = y.reduce((a, b) => a + b, 0) / n;
      
      // 计算斜率和截距
      let numerator = 0;
      let denominator = 0;
      
      for (let i = 0; i < n; i++) {
        numerator += (x[i] - xMean) * (y[i] - yMean);
        denominator += Math.pow(x[i] - xMean, 2);
      }
      
      const slope = denominator === 0 ? 0 : numerator / denominator;
      const intercept = yMean - slope * xMean;
      
      // 计算R²
      let ssTotal = 0;
      let ssResidual = 0;
      
      for (let i = 0; i < n; i++) {
        const yPred = slope * x[i] + intercept;
        ssTotal += Math.pow(y[i] - yMean, 2);
        ssResidual += Math.pow(y[i] - yPred, 2);
      }
      
      let r2 = 0;
      if (ssTotal !== 0) {
        r2 = 1 - (ssResidual / ssTotal);
        // 确保R²在0-1之间
        r2 = Math.max(0, Math.min(1, r2));
      }
      
      return { 
        slope: parseFloat(slope.toFixed(10)), 
        intercept: parseFloat(intercept.toFixed(10)), 
        r2: parseFloat(r2.toFixed(10))
      };
    },
    
    // 验证猜想
    verifyHypothesis(hypothesisId) {
      this.currentHypothesisId = hypothesisId;
      this.updateChart();
    },
    
    // 添加数据行
    addDataRow() {
      this.dataRows.push({
        theta1: null,
        theta2: null
      });
    },
    
    // 删除数据行
    deleteDataRow(index) {
      if (this.dataRows.length <= 2) {
        this.$message({
          message: '至少需要保留2行数据',
          type: 'warning',
          duration: 1500
        });
        return;
      }
      this.dataRows.splice(index, 1);
      this.updateChart();
    },
    
    // 加载示例数据
    loadSampleData() {
      // 精确计算折射角（n=1.5）
      const calculateRefractionAngle = (incidentAngle, n = 1.5) => {
        const sinI = Math.sin(incidentAngle * Math.PI / 180);
        const sinR = sinI / n;
        const refractionAngle = Math.asin(sinR) * 180 / Math.PI;
        return Math.round(refractionAngle * 1000) / 1000; // 保留3位小数
      };

      this.dataRows = [
        { theta1: 10, theta2: calculateRefractionAngle(10) },
        { theta1: 20, theta2: calculateRefractionAngle(20) },
        { theta1: 30, theta2: calculateRefractionAngle(30) },
        { theta1: 40, theta2: calculateRefractionAngle(40) },
        { theta1: 50, theta2: calculateRefractionAngle(50) },
        { theta1: 60, theta2: calculateRefractionAngle(60) }
      ];
      this.updateChart();
      
      this.$message({
        message: '已加载精确计算的示例数据（折射率n=1.5）',
        type: 'success',
        duration: 2000
      });
    },
    
    // 清空所有数据
    clearAllData() {
      this.dataRows = [
        { theta1: null, theta2: null },
        { theta1: null, theta2: null }
      ];
      this.updateChart();
      
      this.$message({
        message: '已清空所有数据',
        type: 'info',
        duration: 1500
      });
    },
    
    // 处理数据变化
    handleDataChange() {
      this.updateChart();
    },
    
    // 切换显示原始数据
    toggleRawData() {
      this.showRawData = !this.showRawData;
      this.updateChart();
    },
    
    // 切换显示回归线
    toggleRegressionLine() {
      this.showRegressionLine = !this.showRegressionLine;
      this.updateChart();
    },
    
    // 检查角度是否有效
    isValidAngle(value) {
      if (value === null || value === '') return false;
      const num = parseFloat(value);
      return !isNaN(num) && num >= 0 && num <= 90;
    },
    
    // 格式化正弦值显示
    formatSin(angle) {
      if (!this.isValidAngle(angle)) return '-';
      return Math.sin(angle * Math.PI / 180).toFixed(4);
    },
    
    // 获取线性度评分条宽度
    getRatingBarWidth() {
      // 确保宽度在0-100%之间
      return Math.max(0, Math.min(this.currentR2, 1)) * 100;
    },
    
    // 根据截距值获取CSS类
    getInterceptClass(intercept) {
      const absIntercept = Math.abs(intercept);
      if (absIntercept < 0.001) return 'intercept-excellent';
      if (absIntercept < 0.01) return 'intercept-good';
      if (absIntercept < 0.1) return 'intercept-fair';
      return 'intercept-poor';
    },
    
    // 根据R²值获取颜色
    getCorrelationColor(r2) {
      if (r2 > 0.95) return 'success';
      if (r2 > 0.85) return 'primary';
      if (r2 > 0.7) return 'warning';
      return 'danger';
    },
    
    // 获取R²值的CSS类
    getR2Class(r2) {
      if (r2 > 0.95) return 'r2-excellent';
      if (r2 > 0.85) return 'r2-good';
      if (r2 > 0.7) return 'r2-fair';
      return 'r2-poor';
    },
    
    // 表格行类名
    tableRowClassName({ rowIndex }) {
      return rowIndex % 2 === 0 ? 'even-row' : 'odd-row';
    }
  },
  
  beforeDestroy() {
    if (this.chart) {
      this.chart.destroy();
    }
  }
};
</script>

<style scoped>
.refraction-experiment {
  font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
  max-width: 1600px;
  margin: 0 auto;
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8f0 100%);
  min-height: 100vh;
}

.main-content {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
}

.left-panel, .right-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.left-panel {
  flex: 1;
  min-width: 500px;
}

.right-panel {
  flex: 1.5;
  min-width: 700px;
}

.data-input-section, .hypothesis-section, .chart-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

h2 {
  color: #2c3e50;
  margin-bottom: 20px;
  font-size: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 2px solid #f0f2f5;
}

h2 i {
  color: #409eff;
}

.data-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 10px;
}

.data-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.data-count-tag {
  font-size: 14px;
  padding: 6px 12px;
}

.data-table-container {
  overflow-x: auto;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.data-table {
  margin-top: 10px;
}

/* 增大表格字体 */
.data-table >>> .el-table__cell {
  font-size: 16px;
}

.data-table >>> .el-input-number {
  width: 150px;
}

.data-table >>> .el-input__inner {
  font-size: 16px;
  height: 40px;
  line-height: 40px;
}

.data-table >>> .el-input-number__decrease,
.data-table >>> .el-input-number__increase {
  width: 32px;
  height: 40px;
  line-height: 40px;
}

.data-table >>> .even-row {
  background-color: #fafafa;
}

.data-table >>> .odd-row {
  background-color: white;
}

.section-description {
  color: #666;
  margin-bottom: 20px;
  font-size: 14px;
  line-height: 1.5;
}

.hypothesis-buttons {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.hypothesis-btn {
  height: auto;
  padding: 15px 10px;
  text-align: left;
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.hypothesis-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.active-hypothesis {
  border-color: #409eff !important;
  background-color: #ecf5ff !important;
}

.btn-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  position: relative;
}

.btn-content i {
  font-size: 20px;
  margin-bottom: 5px;
}

.btn-text {
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  text-align: center;
}

.btn-formula {
  font-size: 14px;
  color: #666;
  font-family: 'Consolas', monospace;
  background: #f8f9fa;
  padding: 2px 6px;
  border-radius: 4px;
  margin-top: 2px;
}

.exploration-tips {
  margin-top: 20px;
  padding: 15px;
  background-color: #f0f9ff;
  border-radius: 8px;
  border-left: 4px solid #67c23a;
}

.exploration-tips p:first-child {
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.exploration-tips p {
  margin: 5px 0;
  color: #606266;
  font-size: 13px;
  line-height: 1.4;
}

.chart-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 15px;
}

.chart-display-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.control-label {
  color: #606266;
  font-size: 14px;
  font-weight: 500;
}

.chart-type-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.r2-tag {
  font-size: 16px;
  padding: 8px 16px;
  font-weight: bold;
  border-radius: 20px;
}

.chart-container {
  height: 400px;
  width: 100%;
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #ebeef5;
  background: #fafafa;
  margin-bottom: 20px;
}

.no-data-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.9);
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
}

.no-data-placeholder {
  text-align: center;
  color: #c0c4cc;
  font-size: 16px;
  z-index: 11;
}

.no-data-placeholder i {
  font-size: 60px;
  margin-bottom: 20px;
  color: #dcdfe6;
}

.no-data-placeholder p.hint {
  font-size: 14px;
  color: #909399;
  margin-top: 10px;
}

.linear-regression-result {
  background: white;
  border-radius: 8px;
  padding: 20px;
  border: 1px solid #e4e7ed;
  margin-top: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.linear-regression-result h3 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #2c3e50;
  font-size: 18px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 2px solid #f0f2f5;
}

.regression-params {
  background: white;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  border: 1px solid #e4e7ed;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.param-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
  height: 100%;
  transition: all 0.3s ease;
}

.param-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  background: white;
}

.param-label {
  font-size: 18px;
  color: #6c757d;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
}

.param-value {
  font-size: 32px;
  font-weight: bold;
  color: #2c3e50;
  font-family: 'Consolas', monospace;
  margin-bottom: 5px;
}

.param-hint {
  font-size: 14px;
  color: #adb5bd;
  text-align: center;
}

.linearity-assessment {
  background: white;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}

.linearity-assessment h4 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #495057;
  display: flex;
  align-items: center;
  gap: 8px;
}

.rating-bar {
  height: 20px;
  background: #f0f0f0;
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 10px;
  position: relative;
}

.rating-fill {
  height: 100%;
  border-radius: 10px;
  transition: width 0.5s ease;
  min-width: 0;
}

.rating-labels {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #6c757d;
}

/* R²值颜色类 */
.r2-excellent {
  color: #28a745;
  font-weight: bold;
  background-color: #d4edda;
}

.r2-good {
  color: #17a2b8;
  font-weight: bold;
  background-color: #d1ecf1;
}

.r2-fair {
  color: #ffc107;
  font-weight: bold;
  background-color: #fff3cd;
}

.r2-poor {
  color: #dc3545;
  font-weight: bold;
  background-color: #f8d7da;
}

.rating-fill.r2-excellent {
  background-color: #28a745;
}

.rating-fill.r2-good {
  background-color: #17a2b8;
}

.rating-fill.r2-fair {
  background-color: #ffc107;
}

.rating-fill.r2-poor {
  background-color: #dc3545;
}

/* 截距值颜色类 */
.intercept-excellent {
  color: #28a745;
  font-weight: bold;
}

.intercept-good {
  color: #17a2b8;
  font-weight: bold;
}

.intercept-fair {
  color: #ffc107;
  font-weight: bold;
}

.intercept-poor {
  color: #dc3545;
  font-weight: bold;
}

/* 响应式设计 */
@media (max-width: 1400px) {
  .main-content {
    flex-direction: column;
  }
  
  .left-panel, .right-panel {
    width: 100%;
    min-width: auto;
  }
  
  .hypothesis-buttons {
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  }
}

@media (max-width: 768px) {
  .refraction-experiment {
    padding: 10px;
  }
  
  .data-controls, .chart-controls {
    flex-direction: column;
    align-items: stretch;
  }
  
  .hypothesis-buttons {
    grid-template-columns: 1fr;
  }
  
  .regression-params .el-col {
    margin-bottom: 10px;
  }
  
  .param-value {
    font-size: 24px;
  }
  
  .param-label {
    font-size: 16px;
  }
}
</style>