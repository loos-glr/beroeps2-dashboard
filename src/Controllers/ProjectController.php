<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Http\JsonResponse;
use App\Http\Request;
use App\Http\Validate;
use App\Services\ProjectService;

final class ProjectController
{
    public function __construct(private readonly ProjectService $projects)
    {
    }

    /** @return array<string, mixed> */
    public function index(): array
    {
        return ['projects' => $this->projects->list()];
    }

    public function store(Request $request): never
    {
        $body = $request->json();
        $project = $this->projects->create(
            (string) Validate::schoolYear($body, true),
            (string) Validate::courseCode($body, true),
            (string) Validate::string($body, 'name', 1, 100),
            Validate::idList($body, 'contextIds', 50) ?? []
        );
        JsonResponse::send(['project' => $project], 201);
    }

    /** @return array<string, mixed> */
    public function update(Request $request): array
    {
        $body = $request->json();
        $fields = array_filter([
            'name' => Validate::string($body, 'name', 1, 100, false),
            'contextIds' => Validate::idList($body, 'contextIds', 50),
        ], static fn ($v) => $v !== null);
        return ['project' => $this->projects->update($request->intParam('id'), $fields)];
    }

    /** @return array<string, mixed> */
    public function destroy(Request $request): array
    {
        $id = $request->intParam('id');
        return ['ok' => true, 'deletedProjectId' => $id, 'deletedTeams' => $this->projects->delete($id)];
    }
}
