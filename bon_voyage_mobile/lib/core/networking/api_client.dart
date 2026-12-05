import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config/app_config.dart';
import '../storage/local_storage.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;

  ApiException(this.message, [this.statusCode]);

  @override
  String toString() => message;
}

class ApiClient {
  final Dio dio;
  final LocalStorageService _storage;

  ApiClient(this._storage)
      : dio = Dio(
          BaseOptions(
            baseUrl: AppConfig.apiBaseUrl,
            connectTimeout: AppConfig.connectTimeout,
            receiveTimeout: AppConfig.receiveTimeout,
            headers: const {'Content-Type': 'application/json'},
          ),
        ) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _storage.getToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (err, handler) async {
          // Safe retry once only for idempotent GET requests on network timeouts.
          if (err.requestOptions.method == 'GET' &&
              err.requestOptions.extra['retried'] != true &&
              (err.type == DioExceptionType.connectionTimeout ||
                  err.type == DioExceptionType.receiveTimeout)) {
            err.requestOptions.extra['retried'] = true;
            try {
              final response = await dio.fetch(err.requestOptions);
              handler.resolve(response);
              return;
            } catch (_) {
              // Fall through to mapped error
            }
          }
          handler.next(err);
        },
      ),
    );
  }

  ApiException mapError(Object error) {
    if (error is DioException) {
      final status = error.response?.statusCode;
      final data = error.response?.data;
      if (data is Map && data['detail'] != null) {
        return ApiException(data['detail'].toString(), status);
      }
      if (error.type == DioExceptionType.connectionError ||
          error.type == DioExceptionType.connectionTimeout) {
        return ApiException(
          'Cannot reach BON VOYAGE API (${AppConfig.apiBaseUrl}). Ensure the FastAPI server is running.',
          0,
        );
      }
      return ApiException(
        error.message ?? 'Network request failed.',
        status,
      );
    }
    return ApiException(error.toString());
  }
}

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(ref.read(localStorageProvider));
});
