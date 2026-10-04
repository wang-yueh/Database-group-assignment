<template>
  <section class="header" id="header" ref="HeadSection">
    <h1>欢迎来到健康管理系统</h1>
    <p>你的营养平衡智能管家~</p>
    <button class="cta-button" @click.prevent="switchToRecords">查看健康状况分析表</button>
  </section>
</template>

<script setup>
const emit = defineEmits(['switch-view'])

function switchToRecords() {
  emit('switch-view', 'analysis')
}
</script>

<style scoped>
.header {
  text-align: center;
  padding: 2em 0;
  background: linear-gradient(135deg, #435089 0%, #22622a 100%);
  color: white;
}
.cta-button {
  margin-top: 1em;
  padding: 0.5em 2em;
  background: #f7f3fb;
  color: #5577ad;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1em;
}
</style>