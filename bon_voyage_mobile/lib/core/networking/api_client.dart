import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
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
      if (kDebugMode) {
        debugPrint(
          '[API] ${error.requestOptions.method} '
          '${error.requestOptions.uri.path} failed: '
          '${error.type.name}${status == null ? '' : ' (HTTP $status)'}.',
        );
      }
      if (error.type == DioExceptionType.connectionError ||
          error.type == DioExceptionType.connectionTimeout ||
          error.type == DioExceptionType.sendTimeout ||
          error.type == DioExceptionType.receiveTimeout) {
        return ApiException(
          'Could not connect to BON VOYAGE services. Check your connection and try again.',
          0,
        );
      }
      if (status == 401) {
        return ApiException(
            'Your session has expired. Please sign in again.', status);
      }
      if (status == 403) {
        return ApiException(
            'You do not have access to this travel information.', status);
      }
      if (status == 404) {
        return ApiException(
            'We could not find the requested travel information.', status);
      }
      if (status == 400 || status == 422) {
        return ApiException(
            'Some trip details need checking. Review them and try again.',
            status);
      }
      if (status == 429) {
        return ApiException(
            'Too many requests right now. Please try again shortly.', status);
      }
      if (status != null && status >= 500) {
        return ApiException(
            'Travel services are temporarily unavailable. Please try again.',
            status);
      }
      return ApiException(
          'The travel request could not be completed. Please try again.',
          status);
    }
    if (kDebugMode) {
      debugPrint('[API] Request failed with ${error.runtimeType}.');
    }
    return ApiException(
        'Something went wrong while loading travel information. Please try again.');
  }
}

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(ref.read(localStorageProvider));
});
