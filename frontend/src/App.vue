<template>
  <el-container class="zhukuangjia">
    <el-aside width="220px" class="zuocequ">
      <Cebianlan />
    </el-aside>
    <el-main class="zhuneirong">
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup>
import Cebianlan from './components/Cebianlan.vue';
</script>

<style scoped>
.zhukuangjia {
  height: 100vh;
}

.zuocequ {
  overflow: hidden;
}

.zhuneirong {
  padding: 20px 24px;
  background-color: #f5f7fa;
  overflow-y: auto;
}
</style>
