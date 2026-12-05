import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/networking/api_client.dart';
import '../../core/storage/local_storage.dart';
import '../models/travel_models.dart';

class AuthState {
  final UserModel? user;
  final bool loading;
  final String? error;

  const AuthState({this.user, this.loading = false, this.error});

  bool get isAuthenticated => user != null;
  bool get isAdmin => user?.role == 'admin';

  AuthState copyWith({
    UserModel? user,
    bool clearUser = false,
    bool? loading,
    String? error,
  }) {
    return AuthState(
      user: clearUser ? null : (user ?? this.user),
      loading: loading ?? this.loading,
      error: error,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  final ApiClient _api;
  final LocalStorageService _storage;

  AuthNotifier(this._api, this._storage) : super(const AuthState(loading: true)) {
    restoreSession();
  }

  Future<void> restoreSession() async {
    final token = await _storage.getToken();
    if (token == null || token.isEmpty) {
      state = const AuthState(loading: false);
      return;
    }
    try {
      final res = await _api.dio.get('/profile');
      state = AuthState(
        user: UserModel.fromJson((res.data as Map).cast<String, dynamic>()),
        loading: false,
      );
    } catch (_) {
      await _storage.deleteToken();
      state = const AuthState(loading: false);
    }
  }

  Future<bool> login(String email, String password) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.dio.post('/auth/login', data: {
        'email': email.trim(),
        'password': password,
      });
      final data = (res.data as Map).cast<String, dynamic>();
      final token = data['access_token']?.toString() ?? '';
      await _storage.saveToken(token);
      state = AuthState(
        user: UserModel.fromJson((data['user'] as Map).cast<String, dynamic>()),
        loading: false,
      );
      return true;
    } catch (e) {
      state = state.copyWith(loading: false, error: _api.mapError(e).message);
      return false;
    }
  }

  Future<bool> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.dio.post('/auth/register', data: {
        'full_name': fullName.trim(),
        'email': email.trim(),
        'password': password,
      });
      final data = (res.data as Map).cast<String, dynamic>();
      final token = data['access_token']?.toString() ?? '';
      await _storage.saveToken(token);
      state = AuthState(
        user: UserModel.fromJson((data['user'] as Map).cast<String, dynamic>()),
        loading: false,
      );
      return true;
    } catch (e) {
      state = state.copyWith(loading: false, error: _api.mapError(e).message);
      return false;
    }
  }

  Future<void> logout() async {
    await _storage.clearPersonalCache();
    state = const AuthState(loading: false);
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(
    ref.read(apiClientProvider),
    ref.read(localStorageProvider),
  );
});
