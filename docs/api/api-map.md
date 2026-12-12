# Cafeteria API 0.0.1

Сводка сгенерирована из [api.json](api.json). Порядок работы описан в [api-map-guide.md](api-map-guide.md).

Знак `?` отмечает параметры и поля, которые спецификация не объявляет обязательными.
Имена схем совпадают с ключами в `components.schemas`.

Серверы из спецификации — `http://localhost:8082`.

Авторизация по умолчанию в спецификации — `bearerAuth`.

## API Админов

- `GET /admin/cafeterias` — Получить все буфеты и их продавцов (`list_1`) · Ответ — `200` `*/*` → `array<AdminCafeteriaDto>`
- `POST /admin/cafeterias` — Создать буфет (`create_5`) · Тело (обязательное) — `application/json` → `CreateCafeteriaDto` · Ответ — `200` без описанного тела
- `PUT /admin/cafeterias/{id}` — Обновить буфет (`update_4`) · Параметры — `path id` → `integer (int64)` · Тело (обязательное) — `application/json` → `UpdateCafeteriaDto` · Ответ — `200` без описанного тела
- `PATCH /admin/cafeterias/{id}` — Деактивировать буфет (`deactivate`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `DELETE /admin/cafeterias/{id}` — Удалить буфет (`delete_3`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `PATCH /admin/cafeterias/{id}/change-seller` — Сменить продавца (`changeSeller`) · Параметры — `path id` → `integer (int64)` · Тело (обязательное) — `application/json` → `ChangeSellerDto` · Ответ — `200` без описанного тела
- `PATCH /admin/cafeterias/{id}/remove-seller` — Снять продавца (`removeSeller`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `PUT /admin/cafeterias/{id}/sellers` — Сохранить список назначенных продавцов (`replaceSellers`) · Параметры — `path id` → `integer (int64)` · Тело (обязательное) — `application/json` → `SellerSelection` · Ответ — `200` без описанного тела
- `POST /admin/categories` — Создать категорию (`create_4`) · Тело (обязательное) — `application/json` → `CreateCategoryDto` · Ответ — `200` без описанного тела
- `PUT /admin/categories/{id}` — Обновить категорию (`update_3`) · Параметры — `path id` → `integer (int64)` · Тело (обязательное) — `application/json` → `UpdateCategoryDto` · Ответ — `200` без описанного тела
- `DELETE /admin/categories/{id}` — Удалить категорию (`delete_2`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `GET /admin/products` — Справочник продуктов (`getAllWithFilters`) · Параметры — `query arg0` → `ProductFilter`, `query arg1` → `Pageable` · Ответ — `200` `*/*` → `PageProductListDto`
- `POST /admin/products` — Создать запись продукта (`create_3`) · Тело (обязательное) — `application/json` → `CreateProductDto` · Ответ — `200` без описанного тела
- `PUT /admin/products/{id}` — Обновить запись продукта (`update_2`) · Параметры — `path id` → `integer (int64)` · Тело (обязательное) — `application/json` → `UpdateProductDto` · Ответ — `200` без описанного тела
- `DELETE /admin/products/{id}` — Удалить запись продукта (`delete_1`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `GET /admin/users` (`list`) · Параметры — `query query?` → `string`, `query role?` → `"ADMIN" | "CLIENT" | "SELLER"`, `query enabled?` → `boolean`, `query arg3` → `Pageable` · Ответ — `200` `*/*` → `PagedModelUserResponseDto`
- `POST /admin/users` — Создать администратора или продавца (`create_2`) · Тело (обязательное) — `application/json` → `CreateStaffUserDto` · Ответ — `201` `*/*` → `UserResponseDto`
- `POST /admin/users/accounts` (`createAccount`) · Тело (обязательное) — `application/json` → `AdminAccountRequest` · Ответ — `201` `*/*` → `UserResponseDto`
- `PATCH /admin/users/{id}` (`updateAccess`) · Параметры — `path id` → `string (uuid)` · Тело (обязательное) — `application/json` → `AccessRequest` · Ответ — `200` `*/*` → `UserResponseDto`

## API Покупателей

- `GET /client/my-orders` — Получение заказов покупателя (`getMyOrders`) · Параметры — `query arg0` → `Pageable`, `query arg1` → `OrderFilter` · Ответ — `200` `*/*` → `PageOrderClientDto`
- `POST /client/my-orders` — Создание заказа (`create_1`) · Тело (обязательное) — `application/json` → `CreateOrderDto` · Ответ — `200` `*/*` → `OrderClientDto`
- `PUT /client/my-orders/{id}` — Обновление заказа покупателя (`update_1`) · Параметры — `path id` → `integer (int64)` · Тело (обязательное) — `application/json` → `UpdateOrderDto` · Ответ — `200` без описанного тела
- `POST /client/my-orders/{id}/cancel` — Отмена заказа покупателя (`cancel`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `POST /client/my-orders/{id}/pay` — Оплата заказа покупателя (`pay`) · Параметры — `path id` → `integer (int64)` · Ответ — `204` без описанного тела

## API Продавцов

- `GET /seller/my-cafeteria` (`getMyCafeteria`) · Ответ — `200` `*/*` → `SellerCafeteria`
- `PATCH /seller/my-cafeteria/break` (`setBreak`) · Параметры — `query active` → `boolean` · Ответ — `200` без описанного тела
- `POST /seller/my-cafeteria/menu-positions` — Создание позиции меню (`create`) · Тело (обязательное) — `application/json` → `CreateMenuPositionDto` · Ответ — `200` без описанного тела
- `GET /seller/my-cafeteria/menu-positions/catalog` (`getCatalog`) · Параметры — `query arg0` → `ProductFilter`, `query arg1` → `Pageable` · Ответ — `200` `*/*` → `PageProductListDto`
- `PUT /seller/my-cafeteria/menu-positions/{id}` — Обновление позиции меню (`update`) · Параметры — `path id` → `integer (int64)` · Тело (обязательное) — `application/json` → `UpdateMenuPositionDto` · Ответ — `200` без описанного тела
- `DELETE /seller/my-cafeteria/menu-positions/{id}` — Удаление позиции меню (`delete`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `GET /seller/my-cafeteria/orders` — Получение заказов буфета продавца (`getMyCafeteriaOrders`) · Параметры — `query arg0` → `Pageable`, `query arg1` → `OrderFilter` · Ответ — `200` `*/*` → `PageOrderSellerDto`
- `PATCH /seller/my-cafeteria/orders/{id}/accept` — Принять заказ (`accept`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `PATCH /seller/my-cafeteria/orders/{id}/cancel` — Отклонить заказ продавцу (`cancel_1`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `PATCH /seller/my-cafeteria/orders/{id}/hand-over` — Выдать заказ (`handOver`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `PATCH /seller/my-cafeteria/orders/{id}/ready` — Сообшить о готовности заказа (`ready`) · Параметры — `path id` → `integer (int64)` · Ответ — `200` без описанного тела
- `PUT /seller/my-cafeteria/shift` (`openShift`) · Тело (обязательное) — `application/json` → `ShiftRequest` · Ответ — `200` без описанного тела
- `DELETE /seller/my-cafeteria/shift` (`endShift`) · Ответ — `200` без описанного тела
- `PATCH /seller/my-cafeteria/switch-status` — Переключение доступности буфета (`switchStatus`) · Параметры — `query newActiveState` → `boolean` · Ответ — `200` без описанного тела

## registration-controller

- `POST /auth/register` (`register`) · Тело (обязательное) — `application/json` → `Registration` · Ответ — `201` без описанного тела

## Публичное API

- `GET /cafeterias` — Получить все доступные буфеты (`getAll_1`) · Ответ — `200` `*/*` → `array<CafeteriaScrollDto>`
- `GET /cafeterias/{cafeteriaId}/menu-positions` — Получить меню выбранного буфета (`getAllWithPagination`) · Параметры — `path cafeteriaId` → `integer (int64)`, `query arg1` → `Pageable`, `query arg2` → `MenuPositionFilter` · Ответ — `200` `*/*` → `PageMenuPositionCardDto`
- `GET /categories` — Получить все категории (`getAll`) · Ответ — `200` `*/*` → `array<CategoryDto>`

## Схемы

- `AccessRequest` — `{role?: "ADMIN" | "CLIENT" | "SELLER", enabled?: boolean}`
- `AdminAccountRequest` — `{username: string (minLength=0, maxLength=255), email: string (email, minLength=0, maxLength=255), firstName: string (minLength=0, maxLength=255), lastName: string (minLength=0, maxLength=255), password: string (minLength=0, maxLength=255), role: "ADMIN" | "CLIENT" | "SELLER"}`
- `AdminCafeteriaDto` — `{id?: integer (int64), title?: string, address?: string, active?: boolean, sellers?: array<Seller>}`
- `CafeteriaScrollDto` — `{id?: integer (int64), title?: string, address?: string, onBreak?: boolean, acceptingOrders?: boolean, closesAt?: string (date-time)}`
- `CategoryDto` — `{id?: integer (int64), title?: string, description?: string}`
- `ChangeSellerDto` — `{newSellerId?: string (uuid)}`
- `CreateCafeteriaDto` — `{title: string (minLength=0, maxLength=255), address: string (minLength=0, maxLength=255)}`
- `CreateCategoryDto` — `{title: string (minLength=0, maxLength=255), description?: string (minLength=0, maxLength=255)}`
- `CreateMenuPositionDto` — `{productId: integer (int64), cafeteriaId?: integer (int64), availableCount?: integer (int32, min=0), pricePerUnit: number}`
- `CreateOrderDto` — `{id?: integer (int64), cafeteriaId?: integer (int64), cafeteriaAddress?: string, expectedTotal?: number, items?: array<CreateOrderItemDto>, idempotency_key?: string}`
- `CreateOrderItemDto` — `{productId?: integer (int64), productName?: string, pricePerUnit?: number, count?: integer (int32)}`
- `CreateProductDto` — `{categoryId: integer (int64), name: string (minLength=0, maxLength=255), pictureUrl?: string (minLength=0, maxLength=255), description?: string (minLength=0, maxLength=255)}`
- `CreateStaffUserDto` — `{username: string (minLength=1), email: string (minLength=1), firstName: string (minLength=1), lastName: string (minLength=1), password: string (minLength=1), role: "ADMIN" | "CLIENT" | "SELLER"}`
- `MenuPositionCardDto` — `{id?: integer (int64), product?: ProductCardDto, availableCount?: integer (int32), version?: integer (int64), pricePerUnit?: number}`
- `MenuPositionFilter` — `{query?: string, categoryIds?: array<integer (int64)>}`
- `OrderClientDto` — `{id?: integer (int64), cafeteriaId?: integer (int64), cafeteriaAddress?: string, pickupTime?: string (date-time), status?: "NOT_PAID" | "PAID" | "ACCEPTED" | "READY" | "DONE" | "CANCELLED", totalPrice?: number, paymentBypassed?: boolean, items?: array<OrderItemDto>}`
- `OrderFilter` — `{query?: string, pickupTimeFrom?: string (date-time), pickupTimeTo?: string (date-time), status?: "NOT_PAID" | "PAID" | "ACCEPTED" | "READY" | "DONE" | "CANCELLED"}`
- `OrderItemDto` — `{id?: integer (int64), orderId?: integer (int64), productId?: integer (int64), productName?: string, pricePerUnit?: number, count?: integer (int32), totalPrice?: number}`
- `OrderSellerDto` — `{id?: integer (int64), clientName?: string, status?: "NOT_PAID" | "PAID" | "ACCEPTED" | "READY" | "DONE" | "CANCELLED", pickupTime?: string (date-time), items?: array<OrderItemDto>}`
- `PageMenuPositionCardDto` — `{totalPages?: integer (int32), totalElements?: integer (int64), size?: integer (int32), content?: array<MenuPositionCardDto>, number?: integer (int32), sort?: SortObject, pageable?: PageableObject, numberOfElements?: integer (int32), first?: boolean, last?: boolean, empty?: boolean}`
- `PageMetadata` — `{size?: integer (int64), number?: integer (int64), totalElements?: integer (int64), totalPages?: integer (int64)}`
- `PageOrderClientDto` — `{totalPages?: integer (int32), totalElements?: integer (int64), size?: integer (int32), content?: array<OrderClientDto>, number?: integer (int32), sort?: SortObject, pageable?: PageableObject, numberOfElements?: integer (int32), first?: boolean, last?: boolean, empty?: boolean}`
- `PageOrderSellerDto` — `{totalPages?: integer (int32), totalElements?: integer (int64), size?: integer (int32), content?: array<OrderSellerDto>, number?: integer (int32), sort?: SortObject, pageable?: PageableObject, numberOfElements?: integer (int32), first?: boolean, last?: boolean, empty?: boolean}`
- `PageProductListDto` — `{totalPages?: integer (int32), totalElements?: integer (int64), size?: integer (int32), content?: array<ProductListDto>, number?: integer (int32), sort?: SortObject, pageable?: PageableObject, numberOfElements?: integer (int32), first?: boolean, last?: boolean, empty?: boolean}`
- `Pageable` — `{page?: integer (int32, min=0), size?: integer (int32, min=1), sort?: array<string>}`
- `PageableObject` — `{offset?: integer (int64), paged?: boolean, pageNumber?: integer (int32), pageSize?: integer (int32), sort?: SortObject, unpaged?: boolean}`
- `PagedModelUserResponseDto` — `{content?: array<UserResponseDto>, page?: PageMetadata}`
- `ProductCardDto` — `{id?: integer (int64), name?: string, pictureUrl?: string, description?: string}`
- `ProductFilter` — `{categoriesIds?: array<integer (int64)>, name?: string}`
- `ProductListDto` — `{id?: integer (int64), categoryTitle?: string, name?: string, pictureUrl?: string, description?: string}`
- `Registration` — `{username: string (minLength=0, maxLength=255), email: string (email, minLength=0, maxLength=255), firstName: string (minLength=0, maxLength=255), lastName: string (minLength=0, maxLength=255), password: string (minLength=0, maxLength=128)}`
- `Seller` — `{id?: string (uuid), username?: string, firstName?: string, lastName?: string, available?: boolean}`
- `SellerCafeteria` — `{id?: integer (int64), title?: string, active?: boolean, onBreak?: boolean, shift?: Shift}`
- `SellerSelection` — `{sellerIds: array<string (uuid)>}`
- `Shift` — `{startsAt?: string (date-time), endsAt?: string (date-time)}`
- `ShiftRequest` — `{startsAt: string (date-time), endsAt: string (date-time)}`
- `SortObject` — `{empty?: boolean, sorted?: boolean, unsorted?: boolean}`
- `UpdateCafeteriaDto` — `{title: string (minLength=0, maxLength=255), address: string (minLength=0, maxLength=255)}`
- `UpdateCategoryDto` — `{title: string (minLength=0, maxLength=255), description?: string (minLength=0, maxLength=255)}`
- `UpdateMenuPositionDto` — `{expectedVersion?: integer (int64, min=0), availableCount?: integer (int32, min=0), pricePerUnit?: number}`
- `UpdateOrderDto` — `{expectedTotal?: number, items?: array<OrderItemDto>}`
- `UpdateProductDto` — `{categoryId: integer (int64), name: string (minLength=0, maxLength=255), pictureUrl?: string (minLength=0, maxLength=255), description?: string (minLength=0, maxLength=255)}`
- `UserResponseDto` — `{id?: string (uuid), username?: string, email?: string, firstName?: string, lastName?: string, role?: "ADMIN" | "CLIENT" | "SELLER", enabled?: boolean}`
