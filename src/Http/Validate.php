<?php

declare(strict_types=1);

namespace App\Http;

/** Kleine validators voor request-bodies; falen met HTTP 422. */
final class Validate
{
    /** @param array<string, mixed> $body */
    public static function string(array $body, string $key, int $min, int $max, bool $required = true): ?string
    {
        if (!array_key_exists($key, $body)) {
            if ($required) {
                throw new HttpException(422, "Veld '{$key}' is verplicht");
            }
            return null;
        }
        if (!is_string($body[$key])) {
            throw new HttpException(422, "Veld '{$key}' moet tekst zijn");
        }
        $value = trim($body[$key]);
        $len = mb_strlen($value);
        if ($len < $min || $len > $max) {
            throw new HttpException(422, "Veld '{$key}' moet {$min}-{$max} tekens zijn");
        }
        return $value;
    }

    /** @param array<string, mixed> $body */
    public static function int(array $body, string $key, int $min, int $max, bool $required = false): ?int
    {
        if (!array_key_exists($key, $body)) {
            if ($required) {
                throw new HttpException(422, "Veld '{$key}' is verplicht");
            }
            return null;
        }
        $value = $body[$key];
        if (is_string($value) && preg_match('/^-?\d{1,9}$/', $value) === 1) {
            $value = (int) $value;
        }
        if (!is_int($value) || $value < $min || $value > $max) {
            throw new HttpException(422, "Veld '{$key}' moet een getal van {$min} t/m {$max} zijn");
        }
        return $value;
    }

    /**
     * @param array<string, mixed> $body
     * @return list<mixed>|null
     */
    public static function list(array $body, string $key, int $maxItems): ?array
    {
        if (!array_key_exists($key, $body)) {
            return null;
        }
        if (!is_array($body[$key]) || !array_is_list($body[$key])) {
            throw new HttpException(422, "Veld '{$key}' moet een lijst zijn");
        }
        if (count($body[$key]) > $maxItems) {
            throw new HttpException(422, "Veld '{$key}' mag maximaal {$maxItems} items bevatten");
        }
        return $body[$key];
    }

    /**
     * Datum 'YYYY-MM-DD'. Afwezig → null; expliciet null of '' → null (wissen).
     *
     * @param array<string, mixed> $body
     */
    public static function date(array $body, string $key): ?string
    {
        $value = $body[$key] ?? null;
        if ($value === null || $value === '') {
            return null;
        }
        if (!is_string($value) || preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m) !== 1 || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
            throw new HttpException(422, "Veld '{$key}' moet de vorm YYYY-MM-DD hebben");
        }
        return $value;
    }

    /** Schooljaar 'YYYY-YYYY' (tweede jaar = eerste + 1). Afwezig en niet verplicht → null. @param array<string, mixed> $body */
    public static function schoolYear(array $body, bool $required): ?string
    {
        $year = self::string($body, 'schoolYear', 9, 9, $required);
        if ($year !== null && (preg_match('/^(\d{4})-(\d{4})$/', $year, $m) !== 1 || (int) $m[2] !== (int) $m[1] + 1)) {
            throw new HttpException(422, "Veld 'schoolYear' moet de vorm 2026-2027 hebben");
        }
        return $year;
    }

    /** Vakcode in hoofdletters. Afwezig en niet verplicht → null. @param array<string, mixed> $body */
    public static function courseCode(array $body, bool $required): ?string
    {
        $course = self::string($body, 'courseCode', 1, 32, $required);
        if ($course === null) {
            return null;
        }
        $course = mb_strtoupper($course);
        if (preg_match('/^[A-Z0-9_-]{1,32}$/', $course) !== 1) {
            throw new HttpException(422, "Veld 'courseCode' mag alleen letters, cijfers, - en _ bevatten");
        }
        return $course;
    }

    /**
     * Lijst van positieve id's (uniek). Afwezig → null.
     *
     * @param array<string, mixed> $body
     * @return list<int>|null
     */
    public static function idList(array $body, string $key, int $maxItems): ?array
    {
        $list = self::list($body, $key, $maxItems);
        if ($list === null) {
            return null;
        }
        $ids = [];
        foreach ($list as $v) {
            if (!is_int($v) || $v < 1 || $v > 4294967295) {
                throw new HttpException(422, "Veld '{$key}' mag alleen positieve id's bevatten");
            }
            $ids[$v] = $v;
        }
        return array_values($ids);
    }
}
