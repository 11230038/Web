import { computed, reactive, ref } from 'vue'
import { MENUS, ROLE_ADMIN, ROLE_MEMBER, ROLE_OWNER } from '../constants/workspace'
import {
  emptyLog,
  emptyMember,
  emptyProject,
  emptySummary,
  emptyTask,
  priorityLabel,
  projectStatusLabel,
  readJson,
  roleLabel,
  summaryTypeLabel,
} from '../utils/workspace'

export function useWorkspaceApp() {
  const token = ref(localStorage.getItem('token') || '')
  const currentUser = ref(readJson('currentUser'))
  const activeMenu = ref(currentUser.value ? 'overview' : 'login')
  const loading = ref(false)
  const saving = ref(false)
  const message = ref(null)
  const errorMessage = computed(() =>
    message.value?.type === 'error' ? message.value.text : '',
  )
  const MESSAGE_DURATION = 5000
  let messageTimer = null
  const taskTitles = reactive({})

  const loginForm = reactive({
    username: '系统管理员',
    password: '123456',
  })

  const collections = reactive({
    projects: [],
    tasks: [],
    logs: [],
    summaries: [],
    members: [],
  })

  const editor = reactive({
    project: emptyProject(),
    task: emptyTask(),
    log: emptyLog(),
    summary: emptySummary(),
    member: emptyMember(),
  })

  const editing = reactive({
    projectId: null,
    taskId: null,
    logId: null,
    memberId: null,
  })

  const modalState = reactive({
    project: false,
    task: false,
    log: false,
    summary: false,
    member: false,
    profile: false,
    password: false,
  })

  const deleteDialog = reactive({
    open: false,
    type: '',
    id: null,
    title: '',
    message: '',
  })

  const passwordForm = reactive({
    oldPassword: '',
    newPassword: '',
  })

  const profileForm = reactive({
    id: null,
    username: '',
    realName: '',
    email: '',
    phone: '',
  })

  const operateLogState = reactive({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 1,
    items: [],
  })

  const isAuthed = computed(() => Boolean(token.value && currentUser.value))
  const isManager = computed(() =>
    Boolean(currentUser.value && [ROLE_ADMIN, ROLE_OWNER].includes(Number(currentUser.value.role))),
  )
  const isAdmin = computed(() => Number(currentUser.value?.role) === ROLE_ADMIN)
  const canCreateProject = computed(() =>
    [ROLE_MEMBER, ROLE_OWNER].includes(Number(currentUser.value?.role)),
  )
  const visibleMenus = computed(() =>
    MENUS.filter((item) => (!item.managerOnly || isManager.value) && (!item.adminOnly || isAdmin.value)),
  )
  const activeMenuLabel = computed(() =>
    MENUS.find((item) => item.key === activeMenu.value)?.label || '工作台',
  )

  const overviewCards = computed(() => {
    const myId = currentUser.value?.userId
    return [
      { title: '项目总数', value: collections.projects.length, accent: 'amber' },
      { title: '任务总数', value: collections.tasks.length, accent: 'blue' },
      {
        title: '进行中任务',
        value: collections.tasks.filter((item) => item.status === 1).length,
        accent: 'green',
      },
      {
        title: '我的任务',
        value: collections.tasks.filter((item) => item.assigneeId === myId).length,
        accent: 'rose',
      },
    ]
  })

  const myTasks = computed(() =>
    collections.tasks.filter((item) => item.assigneeId === currentUser.value?.userId),
  )

  const availableLogTasks = computed(() => {
    if (isAdmin.value) {
      return collections.tasks
    }

    const currentUserId = currentUser.value?.userId
    const baseTasks = collections.tasks.filter(
      (item) => item.assigneeId === currentUserId || item.creatorId === currentUserId,
    )

    if (!editor.log.taskId) {
      return baseTasks
    }

    const editingTask = collections.tasks.find((item) => item.id === editor.log.taskId)
    if (editingTask && !baseTasks.some((item) => item.id === editingTask.id)) {
      return [...baseTasks, editingTask]
    }

    return baseTasks
  })

  function clearMessage() {
    if (messageTimer) {
      clearTimeout(messageTimer)
      messageTimer = null
    }
    message.value = null
  }

  function setMessage(type, text) {
    if (!type || !text) {
      clearMessage()
      return
    }

    clearMessage()
    message.value = {
      type,
      text,
      title: type === 'error' ? '操作失败' : '操作成功',
      key: `${type}-${Date.now()}`,
    }

    messageTimer = setTimeout(() => {
      clearMessage()
    }, MESSAGE_DURATION)
  }

  async function api(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    }

    if (token.value && path !== '/auth/login') {
      headers.token = token.value
    }

    const response = await fetch(path, {
      ...options,
      headers,
    })

    let body = null
    try {
      body = await response.json()
    } catch {
      body = null
    }

    if (!response.ok || (body && body.code && body.code !== 200)) {
      const message = body?.message || `请求失败 (${response.status})`
      if (response.status === 401) {
        logout()
      }
      throw new Error(message)
    }

    return body?.data ?? body
  }

  function resetEditor(type) {
    if (type === 'project') {
      editor.project = emptyProject()
      editing.projectId = null
    }
    if (type === 'task') {
      editor.task = emptyTask()
      editing.taskId = null
    }
    if (type === 'log') {
      editor.log = emptyLog()
      editing.logId = null
    }
    if (type === 'summary') {
      editor.summary = emptySummary()
    }
    if (type === 'member') {
      editor.member = emptyMember()
      editing.memberId = null
    }
  }

  function resetPasswordForm() {
    passwordForm.oldPassword = ''
    passwordForm.newPassword = ''
  }

  function logout() {
    token.value = ''
    currentUser.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('currentUser')
    activeMenu.value = 'login'
  }

  function syncCurrentUserRole() {
    if (!currentUser.value?.userId) return
    const latestUser = collections.members.find((item) => item.id === currentUser.value.userId)
    if (!latestUser) return
    currentUser.value = {
      ...currentUser.value,
      username: latestUser.username,
      realName: latestUser.realName,
      role: latestUser.role,
    }
    localStorage.setItem('currentUser', JSON.stringify(currentUser.value))
  }

  function syncProfileForm() {
    profileForm.id = currentUser.value?.userId || null
    profileForm.username = currentUser.value?.username || ''
    profileForm.realName = currentUser.value?.realName || ''
    profileForm.email = currentUser.value?.email || ''
    profileForm.phone = currentUser.value?.phone || ''
  }

  async function loadCurrentUserProfile() {
    if (!currentUser.value?.userId) return
    try {
      const profile = await api(`/sysUsers/${currentUser.value.userId}`)
      currentUser.value = {
        ...currentUser.value,
        userId: profile.id,
        username: profile.username,
        realName: profile.realName,
        role: profile.role,
        email: profile.email,
        phone: profile.phone,
      }
      localStorage.setItem('currentUser', JSON.stringify(currentUser.value))
    } catch {
      // 忽略资料刷新失败，保留当前登录态。
    }
  }

  function syncTaskTitles(tasks = []) {
    Object.keys(taskTitles).forEach((key) => {
      delete taskTitles[key]
    })
    tasks.forEach((item) => {
      if (item?.id != null && item?.title) {
        taskTitles[item.id] = item.title
      }
    })
  }

  async function loadMissingTaskTitles(summaryList = []) {
    const missingIds = [...new Set(summaryList.map((item) => item?.taskId).filter((id) => id != null))]
      .filter((id) => !taskTitles[id])

    if (!missingIds.length) return

    const fetchedTasks = await Promise.all(
      missingIds.map(async (id) => {
        try {
          return await api(`/taskInfos/${id}`)
        } catch {
          return null
        }
      }),
    )

    fetchedTasks.forEach((item) => {
      if (item?.id != null && item?.title) {
        taskTitles[item.id] = item.title
      }
    })
  }

  async function loadOperateLogs(page = operateLogState.page, pageSize = operateLogState.pageSize) {
    if (!isAuthed.value || !isAdmin.value) {
      operateLogState.page = 1
      operateLogState.pageSize = pageSize
      operateLogState.total = 0
      operateLogState.totalPages = 1
      operateLogState.items = []
      return
    }

    const data = await api(`/operateLogs?page=${page}&pageSize=${pageSize}`)
    operateLogState.page = data.page || 1
    operateLogState.pageSize = data.pageSize || pageSize
    operateLogState.total = data.total || 0
    operateLogState.totalPages = data.totalPages || 1
    operateLogState.items = data.items || []
  }

  async function loadDashboard() {
    if (!isAuthed.value) return
    loading.value = true
    try {
      const [projects, tasks, logs, summaries, members] = await Promise.all([
        api('/projectInfos'),
        api('/taskInfos'),
        api('/taskLogs'),
        api('/taskSummaries'),
        api('/sysUsers'),
      ])
      collections.projects = projects
      collections.tasks = tasks
      collections.logs = logs
      collections.summaries = summaries
      collections.members = members
      syncTaskTitles(tasks)
      await loadMissingTaskTitles(summaries)
      await loadCurrentUserProfile()
      syncCurrentUserRole()
      syncProfileForm()
      await loadOperateLogs()
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      loading.value = false
    }
  }

  async function login() {
    loading.value = true
    setMessage('', '')
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      })
      token.value = data.token
      currentUser.value = data
      localStorage.setItem('token', data.token)
      localStorage.setItem('currentUser', JSON.stringify(data))
      activeMenu.value = 'overview'
      await loadDashboard()
      setMessage('success', `欢迎回来，${data.realName || data.username}。工作台已为你准备就绪。`)
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      loading.value = false
    }
  }

  function userNameById(id) {
    const found = collections.members.find((item) => item.id === id)
    return found?.realName || found?.username || `#${id ?? '-'}`
  }

  function normalizeId(value) {
    const normalized = Number(value)
    return Number.isFinite(normalized) ? normalized : value
  }

  function projectNameById(id) {
    const normalizedId = normalizeId(id)
    return (
      collections.projects.find((item) => normalizeId(item.id) === normalizedId)?.name ||
      `#${id ?? '-'}`
    )
  }

  function taskTitleById(id) {
    return taskTitles[id] || `#${id ?? '-'}`
  }

  function openProjectCreate() {
    if (!canCreateProject.value) {
      setMessage('error', '管理员不参与新建项目')
      return
    }
    resetEditor('project')
    modalState.project = true
  }

  function editProject(item) {
    if (!isManager.value) {
      setMessage('error', '只有管理员或项目负责人可以编辑项目')
      return
    }
    editor.project = { ...emptyProject(), ...item }
    editing.projectId = item.id
    modalState.project = true
  }

  function closeProjectModal() {
    modalState.project = false
    resetEditor('project')
  }

  function editTask(item) {
    editor.task = {
      ...emptyTask(),
      ...item,
      parentId: item.parentId ?? '',
    }
    editing.taskId = item.id
    modalState.task = true
  }

  function editLog(item) {
    editor.log = {
      ...emptyLog(),
      ...item,
    }
    editing.logId = item.id
    modalState.log = true
  }

  function editMember(item) {
    if (!isAdmin.value) {
      setMessage('error', '只有管理员能操作成员列表')
      return
    }
    editor.member = {
      ...emptyMember(),
      ...item,
      password: '',
    }
    editing.memberId = item.id
    modalState.member = true
  }

  function openTaskCreate() {
    if (isAdmin.value) {
      setMessage('error', '管理员不显示新增任务功能')
      return
    }
    resetEditor('task')
    modalState.task = true
  }

  function closeTaskModal() {
    modalState.task = false
    resetEditor('task')
  }

  function openLogCreate() {
    if (isAdmin.value) {
      setMessage('error', '管理员不显示新增记录功能')
      return
    }
    resetEditor('log')
    modalState.log = true
  }

  function closeLogModal() {
    modalState.log = false
    resetEditor('log')
  }

  function openSummaryCreate() {
    if (isAdmin.value) {
      setMessage('error', '管理员不显示新增总结功能')
      return
    }
    resetEditor('summary')
    modalState.summary = true
  }

  function closeSummaryModal() {
    modalState.summary = false
    resetEditor('summary')
  }

  function openMemberCreate() {
    if (!isAdmin.value) {
      setMessage('error', '只有管理员能操作成员列表')
      return
    }
    resetEditor('member')
    modalState.member = true
  }

  function closeMemberModal() {
    modalState.member = false
    resetEditor('member')
  }

  function openProfileModal() {
    syncProfileForm()
    modalState.profile = true
  }

  function closeProfileModal() {
    modalState.profile = false
    syncProfileForm()
  }

  function openPasswordModal() {
    resetPasswordForm()
    modalState.password = true
  }

  function closePasswordModal() {
    modalState.password = false
    resetPasswordForm()
  }

  function openDeleteDialog(type, id, title, message) {
    deleteDialog.open = true
    deleteDialog.type = type
    deleteDialog.id = id
    deleteDialog.title = title
    deleteDialog.message = message
  }

  function closeDeleteDialog() {
    deleteDialog.open = false
    deleteDialog.type = ''
    deleteDialog.id = null
    deleteDialog.title = ''
    deleteDialog.message = ''
  }

  function requestRemoveProject(id) {
    openDeleteDialog('project', id, '删除项目', '确认删除这个项目吗？')
  }

  function requestRemoveTask(id) {
    openDeleteDialog('task', id, '删除任务', '确认删除这个任务吗？')
  }

  function requestRemoveLog(id) {
    openDeleteDialog('log', id, '删除记录', '确认删除这条进度记录吗？')
  }

  function requestRemoveSummary(id) {
    openDeleteDialog('summary', id, '删除总结', '确认删除这条总结吗？')
  }

  function requestRemoveMember(id) {
    openDeleteDialog('member', id, '删除成员', '确认删除这个成员吗？')
  }

  async function submitProject() {
    saving.value = true
    setMessage('', '')
    try {
      if (editing.projectId) {
        if (!isManager.value) {
          throw new Error('只有管理员或项目负责人可以编辑项目')
        }
        const payload = { ...editor.project, ownerId: editor.project.ownerId || null }
        await api('/projectInfos', { method: 'PUT', body: JSON.stringify(payload) })
        setMessage('success', '项目内容已更新。')
      } else {
        if (!canCreateProject.value) {
          throw new Error('管理员不参与新建项目')
        }
        const payload = { ...editor.project, ownerId: currentUser.value?.userId || null }
        await api('/projectInfos', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setMessage('success', '项目创建成功。')
      }
      closeProjectModal()
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      saving.value = false
    }
  }

  async function removeProject(id) {
    try {
      await api(`/projectInfos/${id}`, { method: 'DELETE' })
      setMessage('success', '项目已删除')
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    }
  }

  async function submitTask() {
    saving.value = true
    setMessage('', '')
    try {
      const payload = {
        ...editor.task,
        creatorId: editor.task.creatorId || null,
        assigneeId: editor.task.assigneeId || null,
        projectId: editor.task.projectId || null,
        parentId: editor.task.parentId || null,
      }
      if (editing.taskId) {
        await api('/taskInfos', { method: 'PUT', body: JSON.stringify(payload) })
        setMessage('success', '任务已更新')
      } else {
        await api('/taskInfos', { method: 'POST', body: JSON.stringify(payload) })
        setMessage('success', '任务已创建')
      }
      closeTaskModal()
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      saving.value = false
    }
  }

  async function updateMyTaskStatus(task, status) {
    try {
      await api('/taskInfos', {
        method: 'PUT',
        body: JSON.stringify({ ...task, status }),
      })
      setMessage('success', '任务状态已更新')
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    }
  }

  async function removeTask(id) {
    try {
      await api(`/taskInfos/${id}`, { method: 'DELETE' })
      setMessage('success', '任务已删除')
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    }
  }

  async function submitLog() {
    saving.value = true
    setMessage('', '')
    try {
      const payload = {
        ...editor.log,
        operatorId: editor.log.operatorId || currentUser.value?.userId || null,
        taskId: editor.log.taskId || null,
      }
      if (editing.logId) {
        await api('/taskLogs', { method: 'PUT', body: JSON.stringify(payload) })
        setMessage('success', '进度记录已更新')
      } else {
        await api('/taskLogs', { method: 'POST', body: JSON.stringify(payload) })
        setMessage('success', '进度记录已新增')
      }
      closeLogModal()
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      saving.value = false
    }
  }

  async function removeLog(id) {
    try {
      await api(`/taskLogs/${id}`, { method: 'DELETE' })
      setMessage('success', '进度记录已删除')
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    }
  }

  async function submitSummary() {
    saving.value = true
    setMessage('', '')
    try {
      const payload = {
        ...editor.summary,
        creatorId: editor.summary.creatorId || currentUser.value?.userId || null,
        projectId: editor.summary.projectId || null,
        taskId: editor.summary.taskId || null,
      }
      await api('/taskSummaries', { method: 'POST', body: JSON.stringify(payload) })
      setMessage('success', '总结已新增')
      closeSummaryModal()
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      saving.value = false
    }
  }

  async function removeSummary(id) {
    try {
      await api(`/taskSummaries/${id}`, { method: 'DELETE' })
      setMessage('success', '总结已删除')
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    }
  }

  async function submitMember() {
    saving.value = true
    setMessage('', '')
    try {
      if (!isAdmin.value) {
        throw new Error('只有管理员能操作成员列表')
      }
      const payload = { ...editor.member }
      if (!payload.password) {
        delete payload.password
      }
      if (editing.memberId) {
        await api('/sysUsers', { method: 'PUT', body: JSON.stringify(payload) })
        setMessage('success', '成员已更新')
      } else {
        await api('/sysUsers', { method: 'POST', body: JSON.stringify(payload) })
        setMessage('success', '成员已新增')
      }
      closeMemberModal()
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      saving.value = false
    }
  }

  async function submitProfile() {
    saving.value = true
    setMessage('', '')
    try {
      const payload = {
        id: profileForm.id || currentUser.value?.userId || null,
        username: profileForm.username,
        realName: profileForm.realName,
        email: profileForm.email,
        phone: profileForm.phone,
      }
      await api('/sysUsers', { method: 'PUT', body: JSON.stringify(payload) })
      const latestUser = await api(`/sysUsers/${payload.id}`)
      currentUser.value = {
        ...currentUser.value,
        userId: latestUser.id,
        username: latestUser.username,
        realName: latestUser.realName,
        role: latestUser.role,
        email: latestUser.email,
        phone: latestUser.phone,
      }
      localStorage.setItem('currentUser', JSON.stringify(currentUser.value))
      closeProfileModal()
      await loadDashboard()
      setMessage('success', '个人信息已更新')
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      saving.value = false
    }
  }

  async function removeMember(id) {
    try {
      if (!isAdmin.value) {
        throw new Error('只有管理员能操作成员列表')
      }
      await api(`/sysUsers/${id}`, { method: 'DELETE' })
      setMessage('success', '成员已删除')
      await loadDashboard()
    } catch (error) {
      setMessage('error', error.message)
    }
  }

  async function confirmDelete() {
    const { type, id } = deleteDialog
    if (!type || id == null) {
      closeDeleteDialog()
      return
    }

    closeDeleteDialog()

    if (type === 'project') {
      await removeProject(id)
      return
    }
    if (type === 'task') {
      await removeTask(id)
      return
    }
    if (type === 'log') {
      await removeLog(id)
      return
    }
    if (type === 'summary') {
      await removeSummary(id)
      return
    }
    if (type === 'member') {
      await removeMember(id)
    }
  }

  async function changePassword() {
    saving.value = true
    setMessage('', '')
    try {
      await api('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(passwordForm),
      })
      closePasswordModal()
      setMessage('success', '密码已更新')
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      saving.value = false
    }
  }

  async function refreshOperateLogs() {
    loading.value = true
    try {
      await loadOperateLogs()
    } catch (error) {
      setMessage('error', error.message)
    } finally {
      loading.value = false
    }
  }

  async function updateOperateLogPage(page) {
    operateLogState.page = page
    await refreshOperateLogs()
  }

  async function updateOperateLogPageSize(pageSize) {
    operateLogState.pageSize = pageSize
    operateLogState.page = 1
    await refreshOperateLogs()
  }

  if (isAuthed.value) {
    loadDashboard()
  }

  return {
    activeMenu,
    activeMenuLabel,
    availableLogTasks,
    canCreateProject,
    changePassword,
    clearMessage,
    closeDeleteDialog,
    closeLogModal,
    closeMemberModal,
    closePasswordModal,
    closeProfileModal,
    closeProjectModal,
    closeSummaryModal,
    closeTaskModal,
    collections,
    confirmDelete,
    currentUser,
    deleteDialog,
    editLog,
    editMember,
    editProject,
    editTask,
    editing,
    editor,
    errorMessage,
    isAdmin,
    isAuthed,
    isManager,
    loadDashboard,
    loading,
    login,
    loginForm,
    logout,
    message,
    modalState,
    myTasks,
    operateLogState,
    openLogCreate,
    openMemberCreate,
    openPasswordModal,
    openProfileModal,
    openProjectCreate,
    openSummaryCreate,
    openTaskCreate,
    overviewCards,
    passwordForm,
    profileForm,
    priorityLabel,
    projectNameById,
    projectStatusLabel,
    refreshOperateLogs,
    removeLog,
    removeMember,
    removeProject,
    removeSummary,
    removeTask,
    requestRemoveLog,
    requestRemoveMember,
    requestRemoveProject,
    requestRemoveSummary,
    requestRemoveTask,
    resetEditor,
    roleLabel,
    saving,
    setMessage,
    submitLog,
    submitMember,
    submitProfile,
    submitProject,
    submitSummary,
    submitTask,
    summaryTypeLabel,
    taskTitleById,
    updateMyTaskStatus,
    updateOperateLogPage,
    updateOperateLogPageSize,
    userNameById,
    visibleMenus,
  }
}
