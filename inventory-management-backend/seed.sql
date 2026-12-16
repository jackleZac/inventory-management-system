BEGIN;

-- Suppliers
INSERT INTO "Suppliers" ("Id","TenantId","Name","PhoneNumber","Email","IsDeleted") VALUES
('a0000000-0000-0000-0000-000000000001','256e0806-36fb-48f6-b3f4-4733f2889413','Fresh Farms Co.','+60 82-111-1111','sales@freshfarms.test',false),
('a0000000-0000-0000-0000-000000000002','256e0806-36fb-48f6-b3f4-4733f2889413','Borneo Dry Goods','+60 82-222-2222','orders@borneodry.test',false),
('a0000000-0000-0000-0000-000000000003','256e0806-36fb-48f6-b3f4-4733f2889413','Dairy Supply','+60 82-333-3333',NULL,false);

-- Items
INSERT INTO "Items" ("Id","TenantId","Name","SupplierId","Unit","IsPerishable","Threshold","IsDeleted") VALUES
('b0000000-0000-0000-0000-000000000001','256e0806-36fb-48f6-b3f4-4733f2889413','Chicken Breast','a0000000-0000-0000-0000-000000000001','kg',true,10,false),
('b0000000-0000-0000-0000-000000000002','256e0806-36fb-48f6-b3f4-4733f2889413','Rice','a0000000-0000-0000-0000-000000000002','kg',false,20,false),
('b0000000-0000-0000-0000-000000000003','256e0806-36fb-48f6-b3f4-4733f2889413','Tomatoes','a0000000-0000-0000-0000-000000000001','kg',true,8,false),
('b0000000-0000-0000-0000-000000000004','256e0806-36fb-48f6-b3f4-4733f2889413','Cooking Oil','a0000000-0000-0000-0000-000000000002','L',false,5,false),
('b0000000-0000-0000-0000-000000000005','256e0806-36fb-48f6-b3f4-4733f2889413','Mozzarella','a0000000-0000-0000-0000-000000000003','kg',true,5,false),
('b0000000-0000-0000-0000-000000000006','256e0806-36fb-48f6-b3f4-4733f2889413','Flour','a0000000-0000-0000-0000-000000000002','kg',false,15,false),
('b0000000-0000-0000-0000-000000000007','256e0806-36fb-48f6-b3f4-4733f2889413','Milk','a0000000-0000-0000-0000-000000000003','L',true,10,false),
('b0000000-0000-0000-0000-000000000008','256e0806-36fb-48f6-b3f4-4733f2889413','Eggs','a0000000-0000-0000-0000-000000000001','pcs',true,60,false);

-- Batches (includes one expired, one expiring soon, one low-stock)
INSERT INTO "Batches" ("Id","TenantId","ItemId","BatchNumber","InitialQuantity","CurrentQuantity","ExpiryDate","ReceivedDate","IsUsed","IsDeleted") VALUES
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000001','CHK-001',40,25,now()+interval '5 days',now()-interval '3 days',false,false),
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000001','CHK-000',30,0,now()-interval '2 days',now()-interval '12 days',true,false),
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000002','RICE-001',100,80,NULL,now()-interval '20 days',false,false),
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000003','TOM-001',25,6,now()+interval '2 days',now()-interval '4 days',false,false),
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000004','OIL-001',30,18,NULL,now()-interval '15 days',false,false),
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000005','MOZ-001',15,9,now()+interval '14 days',now()-interval '2 days',false,false),
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000006','FLR-001',50,40,NULL,now()-interval '25 days',false,false),
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000007','MLK-001',40,12,now()+interval '4 days',now()-interval '3 days',false,false),
(gen_random_uuid(),'256e0806-36fb-48f6-b3f4-4733f2889413','b0000000-0000-0000-0000-000000000008','EGG-001',360,200,now()+interval '18 days',now()-interval '5 days',false,false);

-- Menus
INSERT INTO "Menus" ("Id","TenantId","ImageKey","Name","ItemId","Rating","Description","Category","Price","IsDeleted") VALUES
('c0000000-0000-0000-0000-000000000001','256e0806-36fb-48f6-b3f4-4733f2889413','','Grilled Chicken Rice','b0000000-0000-0000-0000-000000000001',4.5,'Grilled chicken served with fragrant rice','Mains',12.90,false),
('c0000000-0000-0000-0000-000000000002','256e0806-36fb-48f6-b3f4-4733f2889413','','Margherita Pizza','b0000000-0000-0000-0000-000000000005',4.7,'Tomato, mozzarella, fresh basil','Mains',18.50,false),
('c0000000-0000-0000-0000-000000000003','256e0806-36fb-48f6-b3f4-4733f2889413','','Tomato Omelette','b0000000-0000-0000-0000-000000000008',4.2,'Fluffy omelette with tomatoes','Breakfast',8.90,false),
('c0000000-0000-0000-0000-000000000004','256e0806-36fb-48f6-b3f4-4733f2889413','','Fried Rice','b0000000-0000-0000-0000-000000000002',4.4,'Wok-fried rice with egg and vegetables','Mains',9.90,false),
('c0000000-0000-0000-0000-000000000005','256e0806-36fb-48f6-b3f4-4733f2889413','','Milk Tea','b0000000-0000-0000-0000-000000000007',4.6,'Classic milk tea','Drinks',5.50,false),
('c0000000-0000-0000-0000-000000000006','256e0806-36fb-48f6-b3f4-4733f2889413','','Garlic Bread','b0000000-0000-0000-0000-000000000006',4.0,'Toasted bread with garlic butter','Sides',6.50,false);

-- Orders: 20 orders spread over the last 20 days
INSERT INTO "Orders" ("Id","TenantId","CustomerName","MenuId","Quantity","Status","OrderDate","IsDeleted")
SELECT
  gen_random_uuid(),
  '256e0806-36fb-48f6-b3f4-4733f2889413',
  (ARRAY['Alice','Bob Lim','Charlie Wong','Diana','Evan Ng'])[1 + (g % 5)],
  (ARRAY['c0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000003',
         'c0000000-0000-0000-0000-000000000004','c0000000-0000-0000-0000-000000000005','c0000000-0000-0000-0000-000000000006'])[1 + (g % 6)]::uuid,
  1 + (g % 4),
  (ARRAY['Pending','Completed','Completed','Cancelled'])[1 + (g % 4)],
  now() - (g || ' days')::interval,
  false
FROM generate_series(1, 20) AS g;

COMMIT;