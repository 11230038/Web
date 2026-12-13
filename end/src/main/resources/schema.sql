CREATE TABLE IF NOT EXISTS sys_user (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    real_name VARCHAR(255) NOT NULL,
    role INT NOT NULL,
    email VARCHAR(255) NULL,
    phone VARCHAR(255) NULL,
    created_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_info (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    owner_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(255) NULL,
    priority INT NOT NULL,
    status INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    created_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_project_info_owner_id FOREIGN KEY (owner_id) REFERENCES sys_user(id)
);

CREATE TABLE IF NOT EXISTS task_info (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    creator_id BIGINT NOT NULL,
    assignee_id BIGINT NOT NULL,
    project_id BIGINT NOT NULL,
    parent_id BIGINT NULL,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(255) NULL,
    priority INT NOT NULL,
    status INT NOT NULL,
    due_date DATE NOT NULL,
    created_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_task_info_creator_id FOREIGN KEY (creator_id) REFERENCES sys_user(id),
    CONSTRAINT fk_task_info_assignee_id FOREIGN KEY (assignee_id) REFERENCES sys_user(id),
    CONSTRAINT fk_task_info_project_id FOREIGN KEY (project_id) REFERENCES project_info(id) ON DELETE CASCADE,
    CONSTRAINT fk_task_info_parent_id FOREIGN KEY (parent_id) REFERENCES task_info(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS task_log (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    operator_id BIGINT NOT NULL,
    task_id BIGINT NOT NULL,
    progress_percent INT NOT NULL,
    content VARCHAR(255) NOT NULL,
    created_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_task_log_operator_id FOREIGN KEY (operator_id) REFERENCES sys_user(id),
    CONSTRAINT fk_task_log_task_id FOREIGN KEY (task_id) REFERENCES task_info(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS task_summary (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    creator_id BIGINT NOT NULL,
    project_id BIGINT NOT NULL,
    task_id BIGINT NOT NULL,
    summary_type INT NOT NULL,
    content VARCHAR(255) NOT NULL,
    created_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_task_summary_creator_id FOREIGN KEY (creator_id) REFERENCES sys_user(id),
    CONSTRAINT fk_task_summary_project_id FOREIGN KEY (project_id) REFERENCES project_info(id) ON DELETE CASCADE,
    CONSTRAINT fk_task_summary_task_id FOREIGN KEY (task_id) REFERENCES task_info(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS operate_log (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    operate_emp_id BIGINT NULL,
    operate_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    class_name VARCHAR(255) NOT NULL,
    method_name VARCHAR(255) NOT NULL,
    method_params TEXT NULL,
    return_value TEXT NULL,
    cost_time BIGINT NOT NULL,
    operate_emp_name VARCHAR(255) NULL,
    INDEX idx_operate_log_time (operate_time),
    INDEX idx_operate_log_emp_id (operate_emp_id),
    CONSTRAINT fk_operate_log_emp_id FOREIGN KEY (operate_emp_id) REFERENCES sys_user(id) ON DELETE SET NULL
);
