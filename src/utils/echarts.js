/**
 * ECharts 按需引入入口
 *
 * 说明：原先各页面使用 `import * as echarts from 'echarts'` 全量引入，
 * 会把所有图表与组件都打进包里（体积 1MB+），首屏加载明显变慢。
 * 这里改为按需注册本项目真正用到的图表/组件，可显著减小打包体积。
 *
 * 使用方式：
 *   import echarts from '@/utils/echarts'
 */
import * as echarts from 'echarts/core'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  AxisPointerComponent,
  MarkLineComponent,
  DataZoomComponent,
  DataZoomInsideComponent,
  DataZoomSliderComponent
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  AxisPointerComponent,
  MarkLineComponent,
  DataZoomComponent,
  DataZoomInsideComponent,
  DataZoomSliderComponent,
  CanvasRenderer
])

/**
 * 获取（或创建）一个图表实例，并复用已有实例更新配置
 * @param {HTMLElement} dom 容器
 * @param {Object|null} instance 已有的图表实例
 * @returns {Object} echarts 实例
 */
export function getChartInstance(dom, instance) {
  if (instance && typeof instance.isDisposed === 'function' && !instance.isDisposed()) {
    return instance
  }
  const existing = typeof echarts.getInstanceByDom === 'function' ? echarts.getInstanceByDom(dom) : null
  if (existing && typeof existing.isDisposed === 'function' && !existing.isDisposed()) {
    return existing
  }
  return echarts.init(dom)
}

export default echarts
