import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';

/**
 * OneCRM HQ: email addresses are matched case-insensitively by people, but the API stores and
 * looks them up exactly. An invite typed as `Name@…` then locked the account out of a login typed
 * as `name@…`. Every `email` (string) and `emails` (string[]) a request carries is trimmed and
 * lower-cased before any handler reads it; `UserSubscriber` does the same when a user is saved.
 */
export function lowercaseEmails(value: unknown, depth = 0): void {
	// ponytail: depth cap keeps a hostile, deeply nested body cheap; real payloads are shallow.
	if (!value || typeof value !== 'object' || depth > 5) return;
	for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
		if (key === 'email' && typeof item === 'string') {
			(value as Record<string, unknown>)[key] = item.trim().toLowerCase();
		} else if (key === 'emails' && Array.isArray(item)) {
			(value as Record<string, unknown>)[key] = item.map((e) => (typeof e === 'string' ? e.trim().toLowerCase() : e));
		} else if (item && typeof item === 'object') {
			lowercaseEmails(item, depth + 1);
		}
	}
}

@Injectable()
export class EmailLowercaseInterceptor implements NestInterceptor {
	intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
		if (context.getType() === 'http') {
			const request = context.switchToHttp().getRequest();
			lowercaseEmails(request?.body);
			lowercaseEmails(request?.query);
		}
		return next.handle();
	}
}
