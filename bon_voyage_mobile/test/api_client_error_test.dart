import 'package:bon_voyage_mobile/core/networking/api_client.dart';
import 'package:bon_voyage_mobile/core/storage/local_storage.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

class _TestStorage extends LocalStorageService {
  @override
  Future<String?> getToken() async => null;
}

void main() {
  final client = ApiClient(_TestStorage());

  test('connection errors become a short, safe user message', () {
    final error = DioException(
      requestOptions: RequestOptions(path: '/journeys/compare'),
      type: DioExceptionType.connectionError,
      message: 'XMLHttpRequest onError callback was called',
    );

    final mapped = client.mapError(error);
    expect(mapped.statusCode, 0);
    expect(mapped.message, contains('Check your connection'));
    expect(mapped.message, isNot(contains('XMLHttpRequest')));
    expect(mapped.message, isNot(contains('127.0.0.1')));
  });

  test('timeouts become a retryable user message', () {
    final error = DioException(
      requestOptions: RequestOptions(path: '/journeys/compare'),
      type: DioExceptionType.receiveTimeout,
    );

    expect(client.mapError(error).message, contains('Check your connection'));
  });

  test('server and malformed response errors do not expose backend bodies', () {
    final error = DioException(
      requestOptions: RequestOptions(path: '/journeys/compare'),
      type: DioExceptionType.badResponse,
      response: Response<dynamic>(
        requestOptions: RequestOptions(path: '/journeys/compare'),
        statusCode: 502,
        data: '<html>upstream internal stack trace</html>',
      ),
    );

    final mapped = client.mapError(error);
    expect(mapped.statusCode, 502);
    expect(mapped.message, contains('temporarily unavailable'));
    expect(mapped.message, isNot(contains('stack trace')));
  });
}
