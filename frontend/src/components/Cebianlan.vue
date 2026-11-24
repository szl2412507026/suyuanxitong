<template>
  <aside class="cebianlan">
    <!-- 顶部品牌标题区 -->
    <div class="dingbulogo">
      <img src="/pic2.png" alt="校徽Logo" class="logotupian" />
      <div class="logowenben">
        <div class="logobiaoti">自贸港跨境溯源链</div>
        <div class="logofubiaoti">区块链存证与多方协同台</div>
      </div>
    </div>

    <!-- 侧边菜单导航 -->
    <el-menu
      :default-active="dangqianLuyou"
      class="caidanzu"
      background-color="#1d2b3a"
      text-color="#bfcbd9"
      active-text-color="#409eff"
      router
    >
      <el-menu-item index="/jiankong">
        <el-icon><Monitor /></el-icon>
        <span>联盟链节点监控</span>
      </el-menu-item>
      <el-menu-item index="/luru">
        <el-icon><EditPen /></el-icon>
        <span>跨境流转与存证</span>
      </el-menu-item>
      <el-menu-item index="/chaxun">
        <el-icon><Search /></el-icon>
        <span>扫码溯源与验真</span>
      </el-menu-item>
    </el-menu>

    <!-- 底部业务后端连接状态指示 -->
    <div class="dibuzhuangtai sy-cursor" title="点击重新检测后端连通性" @click="jianceHouduan">
      <span :class="['zhuangtaidian', houduanZaixian ? 'zaixian' : 'lixian']"></span>
      <span>业务后端 (4000): {{ houduanZaixian ? '已连接' : '未连接' }}</span>
    </div>
  </aside>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { jianchaHouduanJiankang } from '../api/syQingqiu.js';

const route = useRoute();
const houduanZaixian = ref(false);

// 当前激活菜单路径
const dangqianLuyou = computed(() => route.path);

// 检测业务后端 4000 端口是否健康在线
async function jianceHouduan() {
  try {
    const jieguo = await jianchaHouduanJiankang();
    houduanZaixian.value = jieguo?.zhuangtai === 'ok';
    console.log('+++++++++++', '业务后端连通性检测通过');
  } catch (err) {
    houduanZaixian.value = false;
  }
}

onMounted(() => {
  jianceHouduan();
});
</script>

<style scoped>
.cebianlan {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #1d2b3a;
  color: #ffffff;
}

.dingbulogo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 14px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logotupian {
  width: 34px;
  height: 40px;
  object-fit: contain;
  flex-shrink: 0;
}

.logowenben {
  min-width: 0;
}

.logobiaoti {
  font-size: 15px;
  line-height: 1.3;
  font-weight: 600;
  color: #ffffff;
  white-space: nowrap;
}

.logofubiaoti {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.3;
  color: #9cb2c9;
  white-space: nowrap;
}

.caidanzu {
  flex: 1;
  border-right: none;
}

.dibuzhuangtai {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 18px;
  font-size: 12px;
  color: #cbd5e1;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.zhuangtaidian {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.zhuangtaidian.zaixian {
  background-color: #67c23a;
}

.zhuangtaidian.lixian {
  background-color: #f56c6c;
}
</style>
