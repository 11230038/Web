CREATE TABLE IF NOT EXISTS sys_user (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    real_name VARCHAR(255) NOT NULL,
    role INTEGER NOT NULL,
    email VARCHAR(255) NULL,
    phone VARCHAR(255) NULL,
    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

CREATE TABLE IF NOT EXISTS project_info (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(255) NULL,
    priority INTEGER NOT NULL,
    status INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_project_info_owner_id FOREIGN KEY (owner_id) REFERENCES sys_user(id)
)@@

CREATE TABLE IF NOT EXISTS task_info (
    id BIGSERIAL PRIMARY KEY,
    creator_id BIGINT NOT NULL,
    assignee_id BIGINT NOT NULL,
    project_id BIGINT NOT NULL,
    parent_id BIGINT NULL,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(255) NULL,
    priority INTEGER NOT NULL,
    status INTEGER NOT NULL,
    due_date DATE NOT NULL,
    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_task_info_creator_id FOREIGN KEY (creator_id) REFERENCES sys_user(id),
    CONSTRAINT fk_task_info_assignee_id FOREIGN KEY (assignee_id) REFERENCES sys_user(id),
    CONSTRAINT fk_task_info_project_id FOREIGN KEY (project_id) REFERENCES project_info(id) ON DELETE CASCADE,
    CONSTRAINT fk_task_info_parent_id FOREIGN KEY (parent_id) REFERENCES task_info(id) ON DELETE CASCADE
)@@

CREATE TABLE IF NOT EXISTS task_log (
    id BIGSERIAL PRIMARY KEY,
    operator_id BIGINT NOT NULL,
    task_id BIGINT NOT NULL,
    progress_percent INTEGER NOT NULL,
    content VARCHAR(255) NOT NULL,
    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_task_log_operator_id FOREIGN KEY (operator_id) REFERENCES sys_user(id),
    CONSTRAINT fk_task_log_task_id FOREIGN KEY (task_id) REFERENCES task_info(id) ON DELETE CASCADE
)@@

CREATE TABLE IF NOT EXISTS task_summary (
    id BIGSERIAL PRIMARY KEY,
    creator_id BIGINT NOT NULL,
    project_id BIGINT NOT NULL,
    task_id BIGINT NOT NULL,
    summary_type INTEGER NOT NULL,
    content VARCHAR(255) NOT NULL,
    created_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_task_summary_creator_id FOREIGN KEY (creator_id) REFERENCES sys_user(id),
    CONSTRAINT fk_task_summary_project_id FOREIGN KEY (project_id) REFERENCES project_info(id) ON DELETE CASCADE,
    CONSTRAINT fk_task_summary_task_id FOREIGN KEY (task_id) REFERENCES task_info(id) ON DELETE CASCADE
)@@

CREATE TABLE IF NOT EXISTS operate_log (
    id BIGSERIAL PRIMARY KEY,
    operate_emp_id BIGINT NULL,
    operate_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    class_name VARCHAR(255) NOT NULL,
    method_name VARCHAR(255) NOT NULL,
    method_params TEXT NULL,
    return_value TEXT NULL,
    cost_time BIGINT NOT NULL,
    operate_emp_name VARCHAR(255) NULL,
    CONSTRAINT fk_operate_log_emp_id FOREIGN KEY (operate_emp_id) REFERENCES sys_user(id) ON DELETE SET NULL
)@@

CREATE INDEX IF NOT EXISTS idx_operate_log_time ON operate_log (operate_time)@@
CREATE INDEX IF NOT EXISTS idx_operate_log_emp_id ON operate_log (operate_emp_id)@@

CREATE OR REPLACE FUNCTION touch_updated_time() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_time := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql@@

DROP TRIGGER IF EXISTS trg_sys_user_updated ON sys_user@@
CREATE TRIGGER trg_sys_user_updated BEFORE UPDATE ON sys_user FOR EACH ROW EXECUTE PROCEDURE touch_updated_time()@@

DROP TRIGGER IF EXISTS trg_project_info_updated ON project_info@@
CREATE TRIGGER trg_project_info_updated BEFORE UPDATE ON project_info FOR EACH ROW EXECUTE PROCEDURE touch_updated_time()@@

DROP TRIGGER IF EXISTS trg_task_info_updated ON task_info@@
CREATE TRIGGER trg_task_info_updated BEFORE UPDATE ON task_info FOR EACH ROW EXECUTE PROCEDURE touch_updated_time()@@

DROP TRIGGER IF EXISTS trg_task_log_updated ON task_log@@
CREATE TRIGGER trg_task_log_updated BEFORE UPDATE ON task_log FOR EACH ROW EXECUTE PROCEDURE touch_updated_time()@@

DROP TRIGGER IF EXISTS trg_task_summary_updated ON task_summary@@
CREATE TRIGGER trg_task_summary_updated BEFORE UPDATE ON task_summary FOR EACH ROW EXECUTE PROCEDURE touch_updated_time()@@
