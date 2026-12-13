<script setup>
import { computed, ref, watch } from 'vue'
import ActionModal from '../ActionModal.vue'
import PaginationControls from '../PaginationControls.vue'

const props = defineProps({
  canCreateProject: { type: Boolean, default: false },
  collections: { type: Object, required: true },
  editing: { type: Object, required: true },
  editor: { type: Object, required: true },
  isManager: { type: Boolean, default: false },
  modalOpen: { type: Boolean, default: false },
  priorityLabel: { type: Function, required: true },
  projectStatusLabel: { type: Function, required: true },
  saving: { type: Boolean, default: false },
  userNameById: { type: Function, required: true },
})

defineEmits([
  'close-project-modal',
  'create-project',
  'edit-project',
  'remove-project',
  'submit-project',
])

const page = ref(1)
const pageSize = ref(5)
const pageSizeOptions = [5, 10, 12]

const totalPages = computed(() => Math.max(1, Math.ceil(props.collections.projects.length / pageSize.value)))

const pagedProjects = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return props.collections.projects.slice(start, start + pageSize.value)
})

watch([() => props.collections.projects.length, pageSize], () => {
  if (page.value > totalPages.value) {
    page.value = totalPages.value
  }
})
</script>

<template>
  <section class="page-grid">
    <article class="panel wide">
      <div class="panel-head">
        <h3>项目列表</h3>
        <div class="actions">
          <button v-if="canCreateProject" class="primary-btn" @click="$emit('create-project')">
            新建项目
          </button>
        </div>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>项目名</th>
            <th>负责人</th>
            <th>优先级</th>
            <th>状态</th>
            <th>周期</th>
            <th v-if="isManager">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in pagedProjects" :key="item.id">
            <td>{{ item.name }}</td>
            <td>{{ userNameById(item.ownerId) }}</td>
            <td>{{ priorityLabel(item.priority) }}</td>
            <td>{{ projectStatusLabel(item.status) }}</td>
            <td>{{ item.startDate }} ~ {{ item.endDate }}</td>
            <td v-if="isManager" class="actions">
              <button class="text-btn" @click="$emit('edit-project', item)">编辑</button>
              <button class="text-btn danger" @click="$emit('remove-project', item.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>

      <PaginationControls
        :page="page"
        :page-size="pageSize"
        :page-size-options="pageSizeOptions"
        :total="collections.projects.length"
        :total-pages="totalPages"
        @update:page="page = $event"
        @update:page-size="pageSize = $event; page = 1"
      />
    </article>

    <ActionModal
      :open="modalOpen"
      :title="editing.projectId ? '编辑项目' : '新建项目'"
      @close="$emit('close-project-modal')"
    >
      <form class="form-grid" @submit.prevent="$emit('submit-project')">
        <label>
          项目名称
          <input v-model="editor.project.name" required />
        </label>

        <label v-if="editing.projectId">
          项目负责人
          <input :value="userNameById(editor.project.ownerId)" readonly />
        </label>

        <label class="full">
          项目描述
          <textarea v-model="editor.project.description" rows="3" />
        </label>

        <label>
          优先级
          <select v-model.number="editor.project.priority">
            <option :value="0">低</option>
            <option :value="1">中</option>
            <option :value="2">高</option>
          </select>
        </label>

        <label>
          状态
          <select v-model.number="editor.project.status">
            <option :value="0">未开始</option>
            <option :value="1">进行中</option>
            <option :value="2">已完成</option>
          </select>
        </label>

        <label>
          开始日期
          <input v-model="editor.project.startDate" type="date" required />
        </label>

        <label>
          结束日期
          <input v-model="editor.project.endDate" type="date" required />
        </label>

        <button class="primary-btn full" :disabled="saving">
          {{ saving ? '提交中...' : editing.projectId ? '保存项目' : '创建项目' }}
        </button>
      </form>
    </ActionModal>
  </section>
</template>
