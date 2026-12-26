-- Human-friendly order numbers: BX-<yy>-<5 digits>, e.g. BX-26-00042.
-- The uuid `id` stays the internal key; `order_number` is what staff and customers see.
-- Safe to re-run.

create sequence if not exists order_number_seq start 1;

alter table orders add column if not exists order_number text;

-- Number existing orders oldest-first.
update orders o
set order_number = 'BX-' || to_char(o.created_at, 'YY') || '-' || lpad(nextval('order_number_seq')::text, 5, '0')
from (select id from orders where order_number is null order by created_at, id) s
where o.id = s.id;

-- New orders get the next number automatically.
alter table orders
  alter column order_number set default ('BX-' || to_char(now(), 'YY') || '-' || lpad(nextval('order_number_seq')::text, 5, '0'));

alter table orders alter column order_number set not null;

create unique index if not exists orders_order_number_key on orders (order_number);
