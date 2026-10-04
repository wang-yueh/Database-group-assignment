<template>
	<div class="menu-records">
		<h3>本月食物占比</h3>
		<div ref="chartRef" class="chart"></div>
		<div class="counts">
			<div v-for="item in counts" :key="item.name" class="count-item">
				<span class="label">{{ item.name }}</span>
				<span class="value">{{ item.value }}</span>
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick, computed, onBeforeUnmount } from 'vue'

const props = defineProps({
	// 记录数组，示例项：{ date: '2026-05-12', category: '主食', name: '米饭' }
	records: { type: Array, default: () => [] }
})

const chartRef = ref(null)
let chart = null

function getCurrentMonthRecords() {
	const now = new Date()
	const y = now.getFullYear()
	const m = now.getMonth()
	return props.records.filter(r => {
		const dateStr = (r.date || '').toString().replace(/\./g, '-')
		const d = new Date(dateStr)
		return d.getFullYear() === y && d.getMonth() === m
	})
}

function aggregate(records) {
	// 以 key 为英文内部值计数，最终返回中文名称用于图表展示
	const map = { main: 0, snack: 0, fruit: 0, drink: 0 }
	records.forEach(r => {
		const cat = (r.category || '').toString()
		if (map.hasOwnProperty(cat)) {
			map[cat] += 1
		} else {
			// 如果传入的是中文标签，尝试映射回英文 key
			if (cat === '主食' || cat === '主餐') map.main += 1
			else if (cat === '零食') map.snack += 1
			else if (cat === '水果') map.fruit += 1
			else if (cat === '饮品') map.drink += 1
		}
	})
	return [
		{ name: '主食', value: map.main },
		{ name: '零食', value: map.snack },
		{ name: '水果', value: map.fruit },
		{ name: '饮品', value: map.drink }
	]
}

const counts = computed(() => aggregate(getCurrentMonthRecords()))

async function initChart() {
	try {
		const mod = await import('echarts')
		const echarts = mod && (mod.default || mod)
		if (!echarts) {
			console.error('找不到 echarts 导出对象', mod)
			return
		}
		if (!chartRef.value) return
		chart = echarts.init(chartRef.value)
		updateChart()
		// 延迟一次重绘，防止父容器隐藏/尺寸未稳定导致空白
		setTimeout(() => updateChart(), 120)
		window.addEventListener('resize', handleResize)
	} catch (e) {
		console.error('初始化图表失败：', e)
	}
}

function updateChart() {
	if (!chart) return
	const option = {
		title: { text: '本月食物分类占比', left: 'center' },
		tooltip: { trigger: 'item' },
		legend: { orient: 'horizontal', bottom: 0 },
		series: [
			{
				name: '食物占比',
				type: 'pie',
				radius: ['40%', '70%'],
				avoidLabelOverlap: false,
				label: { show: true, formatter: '{b}: {d}%' },
				emphasis: { label: { show: true, fontSize: '16', fontWeight: 'bold' } },
				data: counts.value
			}
		]
	}
	chart.setOption(option)
}

function handleResize() {
	if (chart) chart.resize()
}

onMounted(async () => {
	await nextTick()
	await initChart()
})

watch(
	() => props.records,
	() => {
		updateChart()
	},
	{ deep: true }
)

// 当计算后的 counts 变化时也更新图表（更精确）
watch(counts, (v) => {
  try {
    updateChart()
  } catch (e) {
    console.error('更新图表失败：', e)
  }
})

onBeforeUnmount(() => {
	window.removeEventListener('resize', handleResize)
	if (chart) {
		chart.dispose()
		chart = null
	}
})
</script>

<style scoped>
.menu-records { padding: 12px }
.chart { width: 100%; height: 320px }
.counts { display: flex; gap: 12px; margin-top: 8px; flex-wrap: wrap }
.count-item { background: #f7f7f7; padding: 6px 10px; border-radius: 6px }
.label { font-weight: 600; margin-right: 8px }
.value { color: #333 }
</style>
