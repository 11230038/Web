package com.example.end.service.impl;

import com.example.end.config.UserRoleConfig;
import com.example.end.mapper.SysUserMapper;
import com.example.end.auth.PasswordUtil;
import com.example.end.pojo.SysUser;
import com.example.end.service.SysUserService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SysUserImpl implements SysUserService {

    private final SysUserMapper sysUserMapper;

    public SysUserImpl(SysUserMapper sysUserMapper) {
        this.sysUserMapper = sysUserMapper;
    }

    @Override
    public SysUser add(SysUser sysUser) {
        if (sysUser.getPassword() != null && !sysUser.getPassword().isBlank()) {
            sysUser.setPassword(PasswordUtil.md5(sysUser.getPassword().trim()));
        }
        sysUserMapper.insert(sysUser);
        return sysUser;
    }

    @Override
    public boolean deleteById(Long id) {
        return sysUserMapper.deleteById(id) > 0;
    }

    @Override
    public boolean updateById(SysUser sysUser) {
        SysUser existingUser = sysUserMapper.selectById(sysUser.getId());
        if (existingUser == null) {
            return false;
        }
        if (sysUser.getPassword() == null || sysUser.getPassword().isBlank()) {
            sysUser.setPassword(existingUser.getPassword());
        } else {
            sysUser.setPassword(PasswordUtil.md5(sysUser.getPassword().trim()));
        }
        if (sysUser.getRole() == null) {
            sysUser.setRole(existingUser.getRole());
        }
        return sysUserMapper.updateById(sysUser) > 0;
    }

    @Override
    public boolean updatePasswordById(Long id, String rawPassword) {
        if (id == null || rawPassword == null || rawPassword.isBlank()) {
            return false;
        }
        return sysUserMapper.updatePasswordById(id, PasswordUtil.md5(rawPassword.trim())) > 0;
    }

    @Override
    public boolean updateRoleById(Long id, Integer role) {
        return sysUserMapper.updateRoleById(id, role) > 0;
    }

    @Override
    public SysUser getById(Long id) {
        return sysUserMapper.selectById(id);
    }

    @Override
    public SysUser getByUsername(String username) {
        return sysUserMapper.selectByUsername(username);
    }

    @Override
    public List<SysUser> getAll() {
        return sysUserMapper.selectAll().stream()
                .filter(user -> user.getRole() == null || user.getRole() != UserRoleConfig.ROLE_ADMIN)
                .toList();
    }
}
