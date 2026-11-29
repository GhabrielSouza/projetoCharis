<?php

namespace App\Http\Controllers;

use App\Http\Requests\CestaRequest;
use App\Models\CestaBasicaEntregue;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CestaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $cestas = CestaBasicaEntregue::query()
            ->with('beneficiario:id,nome,cpf')
            ->when($request->filled('beneficiario_id'), fn ($q) => $q->where('beneficiario_id', $request->integer('beneficiario_id')))
            ->when($request->filled('data_inicio'), fn ($q) => $q->whereDate('data_entrega', '>=', $request->date('data_inicio')))
            ->when($request->filled('data_fim'), fn ($q) => $q->whereDate('data_entrega', '<=', $request->date('data_fim')))
            ->latest('data_entrega')
            ->get();

        return response()->json($cestas);
    }

    public function store(CestaRequest $request): JsonResponse
    {
        $cesta = CestaBasicaEntregue::create($request->validated());

        return response()->json($cesta->load('beneficiario:id,nome,cpf'), 201);
    }

    public function show(CestaBasicaEntregue $cesta): CestaBasicaEntregue
    {
        return $cesta->load('beneficiario:id,nome,cpf');
    }

    public function update(CestaRequest $request, CestaBasicaEntregue $cesta): CestaBasicaEntregue
    {
        $cesta->update($request->validated());

        return $cesta->load('beneficiario:id,nome,cpf');
    }

    public function destroy(CestaBasicaEntregue $cesta): JsonResponse
    {
        $cesta->delete();

        return response()->json(['message' => 'Entrega de cesta removida com sucesso.']);
    }
}
