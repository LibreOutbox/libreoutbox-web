/**
 * Typed access to the LibreOutbox API, derived from the generated OpenAPI types
 * (`src/lib/api/generated/schema.ts`, `npm run generate:api`). Paths, path parameters, query
 * parameters, request bodies and response bodies are checked at compile time; cross-cutting concerns
 * (cookies, CSRF, workspace header, errors) stay in {@link apiRequest}.
 */
import { apiRequest, type ApiRequestOptions, type HttpMethod, type Query } from "./client";
import type { components, paths } from "./generated/schema";

export type Schemas = components["schemas"];
/** A schema of the API by name, for example `Schema<"TemplateResponse">`. */
export type Schema<Name extends keyof Schemas> = Schemas[Name];

export type ApiPath = keyof paths;
type Method = "get" | "post" | "put" | "patch" | "delete";

/** Paths that support the given method. */
export type PathsWith<M extends Method> = {
  [P in ApiPath]: [NonNullable<paths[P][M]>] extends [never] ? never : P;
}[ApiPath];

type Operation<P extends ApiPath, M extends Method> = NonNullable<paths[P][M]>;

type SuccessStatus = 200 | 201 | 202 | 204;
type Responses<O> = O extends { responses: infer R } ? R : never;
type SuccessResponse<O> = Responses<O>[Extract<keyof Responses<O>, SuccessStatus>];
type ContentOf<R> = R extends { content: infer C } ? C[keyof C] : undefined;

/** The success body of an operation (`undefined` for `204 No Content`). */
export type ApiResult<P extends ApiPath, M extends Method> = ContentOf<
  SuccessResponse<Operation<P, M>>
>;

type RequestBodyOf<O> = O extends { requestBody?: { content: infer C } } ? C[keyof C] : never;
/** The JSON request body of an operation. */
export type ApiBody<P extends ApiPath, M extends Method> = RequestBodyOf<Operation<P, M>>;

type ParametersOf<O> = O extends { parameters: infer Params } ? Params : never;
type PathParamsOf<O> =
  ParametersOf<O> extends { path: infer PathParams } ? NonNullable<PathParams> : never;
type QueryOf<O> = ParametersOf<O> extends { query?: infer Q } ? NonNullable<Q> : never;

/** Query parameters of an operation. */
export type ApiQuery<P extends ApiPath, M extends Method> = QueryOf<Operation<P, M>>;

type CommonOptions = Pick<
  ApiRequestOptions<unknown>,
  "workspaceScoped" | "workspaceId" | "redirectOnUnauthorized" | "signal"
>;

type PathOption<O> = [PathParamsOf<O>] extends [never]
  ? { params?: undefined }
  : { params: PathParamsOf<O> };
type QueryOption<O> = [QueryOf<O>] extends [never] ? { query?: undefined } : { query?: QueryOf<O> };
type BodyOption<O> = [RequestBodyOf<O>] extends [never]
  ? { body?: undefined }
  : { body: RequestBodyOf<O> };

export type ApiOptions<P extends ApiPath, M extends Method> = CommonOptions &
  PathOption<Operation<P, M>> &
  QueryOption<Operation<P, M>> &
  (M extends "get" | "delete" ? { body?: undefined } : BodyOption<Operation<P, M>>);

type HasRequired<O> = [PathParamsOf<O>] extends [never]
  ? [RequestBodyOf<O>] extends [never]
    ? false
    : O extends { requestBody: unknown }
      ? true
      : false
  : true;

/** Options are required when the operation has path parameters or a required body. */
type ArgsFor<P extends ApiPath, M extends Method> =
  HasRequired<Operation<P, M>> extends true
    ? [options: ApiOptions<P, M>]
    : [options?: ApiOptions<P, M>];

/** Replaces `{name}` segments with URL-encoded values. */
export function resolvePath(template: string, params?: Record<string, unknown>): string {
  return template.replace(/\{([^}]+)\}/g, (_match, name: string) => {
    const value = params?.[name];

    if (value === undefined || value === null || value === "") {
      throw new Error(`Missing path parameter "${name}" for ${template}`);
    }

    return encodeURIComponent(typeof value === "string" ? value : JSON.stringify(value));
  });
}

function call<P extends ApiPath, M extends Method>(
  method: M,
  path: P,
  options: ApiOptions<P, M> | undefined,
): Promise<ApiResult<P, M>> {
  const { params, query, body, ...rest } = (options ?? {}) as CommonOptions & {
    params?: Record<string, unknown>;
    query?: Query;
    body?: unknown;
  };

  return apiRequest<ApiResult<P, M>>(resolvePath(path, params), {
    ...rest,
    method: method.toUpperCase() as HttpMethod,
    query,
    body,
  });
}

/** Typed API calls: `api.get("/api/v1/templates/{id}", { params: { id } })`. */
export const api = {
  get<P extends PathsWith<"get">>(path: P, ...[options]: ArgsFor<P, "get">) {
    return call("get", path, options);
  },
  post<P extends PathsWith<"post">>(path: P, ...[options]: ArgsFor<P, "post">) {
    return call("post", path, options);
  },
  put<P extends PathsWith<"put">>(path: P, ...[options]: ArgsFor<P, "put">) {
    return call("put", path, options);
  },
  patch<P extends PathsWith<"patch">>(path: P, ...[options]: ArgsFor<P, "patch">) {
    return call("patch", path, options);
  },
  delete<P extends PathsWith<"delete">>(path: P, ...[options]: ArgsFor<P, "delete">) {
    return call("delete", path, options);
  },
};
