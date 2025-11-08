<template>
  <div class="app-container">
    <el-container>
      <el-header class="app-header">
        <h1>Welcome to Monorepo Frontend</h1>
      </el-header>
      <el-main class="app-main">
        <el-card class="welcome-card">
          <template #header>
            <div class="card-header">
              <span>Landing Page</span>
            </div>
          </template>
          <p>This is a Vue 3 + Vite + Element Plus frontend application.</p>
          <p>
            Backend API Status: <strong>{{ apiStatus }}</strong>
          </p>
          <el-button type="primary" @click="checkHealth">Check Backend Health</el-button>
          <div v-if="healthData" class="health-response">
            <el-alert
              :title="`Backend Status: ${healthData.status}`"
              type="success"
              :closable="false"
              show-icon
            >
              {{ healthData.message }} ({{ healthData.timestamp }})
            </el-alert>
          </div>
        </el-card>
      </el-main>
      <el-footer class="app-footer">
        <p>&copy; 2024 Monorepo Project. All rights reserved.</p>
      </el-footer>
    </el-container>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const apiStatus = ref('Unknown');
const healthData = ref(null);

const checkHealth = async () => {
  try {
    const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
    const response = await fetch(`${apiUrl}/api/health`);
    if (response.ok) {
      const data = await response.json();
      healthData.value = data;
      apiStatus.value = 'Connected';
    } else {
      apiStatus.value = 'Error';
    }
  } catch (error) {
    console.error('Error checking health:', error);
    apiStatus.value = 'Disconnected';
  }
};

// Check health on mount
checkHealth();
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.app-header h1 {
  margin: 0;
  font-size: 24px;
}

.app-main {
  flex: 1;
  padding: 40px 20px;
  background: #f5f5f5;
}

.welcome-card {
  max-width: 600px;
  margin: 0 auto;
}

.card-header {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.welcome-card p {
  margin: 15px 0;
  line-height: 1.6;
  color: #666;
}

.health-response {
  margin-top: 20px;
}

.app-footer {
  background: #333;
  color: white;
  text-align: center;
  padding: 20px;
}

.app-footer p {
  margin: 0;
}
</style>
