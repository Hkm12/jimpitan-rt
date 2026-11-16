<?php

namespace App\Core\Http\Responses;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Pembentuk respons API yang konsisten (docs/05-api-konvensi.md §3).
 */
final class ApiResponse
{
    public static function data(mixed $data, int $status = 200): JsonResponse
    {
        if ($data instanceof JsonResource) {
            $data = $data->resolve(request());
        }

        return response()->json(['data' => $data], $status);
    }

    /**
     * @param  class-string<JsonResource>  $resource
     */
    public static function paginasi(LengthAwarePaginator $paginator, string $resource): JsonResponse
    {
        return response()->json([
            'data' => $resource::collection($paginator->getCollection())->resolve(request()),
            'meta' => [
                'halaman' => $paginator->currentPage(),
                'per_halaman' => $paginator->perPage(),
                'total' => $paginator->total(),
                'total_halaman' => $paginator->lastPage(),
            ],
        ]);
    }

    public static function kosong(): JsonResponse
    {
        return response()->json(null, 204);
    }

    /**
     * @param  array<string, mixed>|null  $detail
     */
    public static function error(string $kode, string $pesan, int $status, ?array $detail = null): JsonResponse
    {
        $error = ['kode' => $kode, 'pesan' => $pesan];
        if ($detail !== null) {
            $error['detail'] = $detail;
        }

        return response()->json(['error' => $error], $status);
    }
}
