package com.example.end.auth;

import com.example.end.audit.Log;
import com.example.end.pojo.Result;
import com.example.end.pojo.SysUser;
import com.example.end.service.SysUserService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final AuthService authService;
    private final AccessService accessService;
    private final SysUserService sysUserService;

    public AuthController(AuthService authService, AccessService accessService, SysUserService sysUserService) {
        this.authService = authService;
        this.accessService = accessService;
        this.sysUserService = sysUserService;
    }

    @PostMapping("/login")
    public Result<AuthLoginResponse> login(@RequestBody AuthLoginRequest request) {
        try {
            return Result.success(authService.login(request));
        } catch (IllegalArgumentException e) {
            return Result.error(401, e.getMessage());
        }
    }

    @Log("修改密码")
    @PostMapping("/change-password")
    public Result<Boolean> changePassword(@RequestBody PasswordChangeRequest request) {
        SysUser currentUser = accessService.currentUser();
        if (currentUser == null) {
            return Result.error(401, "未登录");
        }
        if (request == null || isBlank(request.getOldPassword()) || isBlank(request.getNewPassword())) {
            return Result.error(400, "原密码和新密码不能为空");
        }
        if (!PasswordUtil.matches(request.getOldPassword(), currentUser.getPassword())) {
            return Result.error(400, "原密码错误");
        }
        return Result.success(sysUserService.updatePasswordById(currentUser.getId(), request.getNewPassword()));
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
