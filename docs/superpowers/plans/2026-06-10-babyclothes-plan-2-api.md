# BabyClothes — Plan 2: API `apps/api` (Elixir)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar a API REST completa com autenticação Google, CRUD de peças/crianças, SSE para chat e notificações, gRPC client e Oban worker de crescimento.
**Architecture:** Plug.Router + Bandit, contextos Ecto por domínio, SSE via send_chunked, gRPC client via :grpc library.
**Tech Stack:** Elixir 1.17, Plug, Bandit, Ecto, PostgreSQL, JOSE, Oban, ex_aws_s3, :grpc
**Prerequisite:** Plan 0 completo (apps/api scaffoldado, PostgreSQL acessível)

---

## File Map

```
apps/api/
├── mix.exs                                        # já existe (Plan 0)
├── config/
│   ├── config.exs                                 # já existe
│   ├── dev.exs                                    # já existe
│   └── runtime.exs                                # já existe
├── priv/
│   ├── repo/migrations/
│   │   ├── 20260610000001_create_users.exs
│   │   ├── 20260610000002_create_children.exs
│   │   ├── 20260610000003_create_child_measurements.exs
│   │   ├── 20260610000004_create_items.exs
│   │   ├── 20260610000005_create_item_photos.exs
│   │   ├── 20260610000006_create_notifications.exs
│   │   └── 20260610000007_create_feature_flags.exs
│   └── proto/
│       └── agent.proto                            # copiado de /proto/
├── lib/
│   └── api/
│       ├── application.ex                         # atualizado
│       ├── router.ex                              # atualizado
│       ├── repo.ex                                # já existe
│       ├── auth.ex
│       ├── storage.ex
│       ├── plugs/
│       │   ├── auth.ex
│       │   └── internal_key.ex
│       ├── users/
│       │   └── user.ex
│       ├── children/
│       │   ├── child.ex
│       │   └── measurement.ex
│       ├── items/
│       │   ├── item.ex
│       │   └── photo.ex
│       ├── notifications/
│       │   └── notification.ex
│       ├── feature_flags/
│       │   └── feature_flag.ex
│       ├── agent_client.ex
│       └── workers/
│           └── growth_check_worker.ex
└── test/
    ├── test_helper.exs
    ├── support/
    │   └── factory.ex
    └── api/
        ├── auth_test.exs
        ├── items_test.exs
        ├── children_test.exs
        ├── notifications_test.exs
        ├── feature_flags_test.exs
        ├── catalog_test.exs
        └── smoke_test.exs
```

---

## Task 1 — ExUnit setup + factories

**Files:**
- Create: `test/test_helper.exs`
- Create: `test/support/factory.ex`

- [ ] **Step 1: Write `test/test_helper.exs`**

```elixir
ExUnit.start()
Ecto.Adapters.SQL.Sandbox.mode(Api.Repo, :manual)
```

- [ ] **Step 2: Write `test/support/factory.ex`**

```elixir
defmodule Api.Factory do
  use ExMachina.Ecto, repo: Api.Repo

  alias Api.Users.User
  alias Api.Children.Child
  alias Api.Children.Measurement
  alias Api.Items.Item
  alias Api.Items.Photo
  alias Api.Notifications.Notification

  def user_factory do
    %User{
      email: sequence(:email, &"user#{&1}@example.com"),
      name: sequence(:name, &"User #{&1}"),
      avatar_url: "https://example.com/avatar.png",
      google_id: sequence(:google_id, &"google_#{&1}")
    }
  end

  def child_factory do
    %Child{
      user: build(:user),
      name: sequence(:name, &"Child #{&1}"),
      birth_date: ~D[2023-01-15],
      birth_weight_g: 3200,
      birth_height_cm: 50
    }
  end

  def measurement_factory do
    %Measurement{
      child: build(:child),
      recorded_at: DateTime.utc_now(),
      weight_g: 5000,
      height_cm: 60,
      clothing_size: "P"
    }
  end

  def item_factory do
    %Item{
      seller: build(:user),
      title: sequence(:title, &"Item #{&1}"),
      description: "Ótima peça em bom estado",
      category: "body",
      gender: :unisex,
      clothing_size: "M",
      condition: :like_new,
      price_cents: 3500,
      status: :active
    }
  end

  def photo_factory do
    %Photo{
      item: build(:item),
      url: sequence(:url, &"https://cdn.example.com/photo#{&1}.jpg"),
      position: 0
    }
  end

  def notification_factory do
    %Notification{
      user: build(:user),
      type: :growth_prediction,
      title: "Seu bebê vai crescer!",
      body: "Sofia precisará de tamanho M em breve.",
      metadata: %{},
      read_at: nil
    }
  end
end
```

- [ ] **Step 3: Update `test/support/data_case.ex`** (criar helper de caso de teste)

```elixir
defmodule Api.DataCase do
  use ExUnit.CaseTemplate

  using do
    quote do
      alias Api.Repo
      import Ecto
      import Ecto.Changeset
      import Ecto.Query
      import Api.Factory
    end
  end

  setup tags do
    :ok = Ecto.Adapters.SQL.Sandbox.checkout(Api.Repo)

    unless tags[:async] do
      Ecto.Adapters.SQL.Sandbox.mode(Api.Repo, {:shared, self()})
    end

    :ok
  end
end
```

- [ ] **Step 4: Update `test/support/conn_case.ex`**

```elixir
defmodule Api.ConnCase do
  use ExUnit.CaseTemplate

  using do
    quote do
      import Plug.Conn
      import Plug.Test
      import Api.Factory
      alias Api.Router
    end
  end

  setup tags do
    :ok = Ecto.Adapters.SQL.Sandbox.checkout(Api.Repo)

    unless tags[:async] do
      Ecto.Adapters.SQL.Sandbox.mode(Api.Repo, {:shared, self()})
    end

    {:ok, conn: Plug.Test.conn(:get, "/")}
  end
end
```

- [ ] **Step 5: Commit**

```bash
cd apps/api
git add test/
git commit -m "test: ExUnit setup, DataCase, ConnCase e factories"
```

---

## Task 2 — Migrations

**Todas as tabelas da spec seção 3.2, com DDL completo.**

- [ ] **Step 1: Criar migration `create_users`**

```bash
cd apps/api
mix ecto.gen.migration create_users
```

Editar o arquivo gerado em `priv/repo/migrations/*_create_users.exs`:

```elixir
defmodule Api.Repo.Migrations.CreateUsers do
  use Ecto.Migration

  def change do
    execute "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\"", ""

    create table(:users, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("uuid_generate_v4()")
      add :email, :text, null: false
      add :name, :text, null: false
      add :avatar_url, :text
      add :google_id, :text, null: false

      timestamps(type: :utc_datetime_usec)
    end

    create unique_index(:users, [:email])
    create unique_index(:users, [:google_id])
  end
end
```

- [ ] **Step 2: Criar migration `create_children`**

```bash
mix ecto.gen.migration create_children
```

```elixir
defmodule Api.Repo.Migrations.CreateChildren do
  use Ecto.Migration

  def change do
    create table(:children, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("uuid_generate_v4()")
      add :user_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :name, :text, null: false
      add :birth_date, :date, null: false
      add :birth_weight_g, :integer, null: false
      add :birth_height_cm, :integer, null: false

      add :created_at, :utc_datetime_usec, null: false, default: fragment("NOW()")
    end

    create index(:children, [:user_id])
  end
end
```

- [ ] **Step 3: Criar migration `create_child_measurements`**

```bash
mix ecto.gen.migration create_child_measurements
```

```elixir
defmodule Api.Repo.Migrations.CreateChildMeasurements do
  use Ecto.Migration

  @valid_sizes ~w(RN P M G GG 1 2 3 4 6 8)

  def change do
    create table(:child_measurements, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("uuid_generate_v4()")
      add :child_id, references(:children, type: :uuid, on_delete: :delete_all), null: false
      add :recorded_at, :utc_datetime_usec, null: false, default: fragment("NOW()")
      add :weight_g, :integer, null: false
      add :height_cm, :integer, null: false
      add :clothing_size, :text, null: false
    end

    create index(:child_measurements, [:child_id])
    create index(:child_measurements, [:recorded_at])

    valid_sizes_sql = Enum.map_join(@valid_sizes, ", ", &"'#{&1}'")

    execute(
      "ALTER TABLE child_measurements ADD CONSTRAINT chk_measurement_size CHECK (clothing_size IN (#{valid_sizes_sql}))",
      "ALTER TABLE child_measurements DROP CONSTRAINT chk_measurement_size"
    )
  end
end
```

- [ ] **Step 4: Criar migration `create_items`**

```bash
mix ecto.gen.migration create_items
```

```elixir
defmodule Api.Repo.Migrations.CreateItems do
  use Ecto.Migration

  @valid_sizes ~w(RN P M G GG 1 2 3 4 6 8)

  def change do
    execute "CREATE TYPE item_condition AS ENUM ('new', 'like_new', 'used')", "DROP TYPE item_condition"
    execute "CREATE TYPE item_status AS ENUM ('active', 'sold', 'paused')", "DROP TYPE item_status"
    execute "CREATE TYPE item_gender AS ENUM ('male', 'female', 'unisex')", "DROP TYPE item_gender"

    create table(:items, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("uuid_generate_v4()")
      add :seller_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :title, :text, null: false
      add :description, :text
      add :category, :text, null: false
      add :gender, :item_gender, null: false
      add :clothing_size, :text, null: false
      add :condition, :item_condition, null: false
      add :price_cents, :integer, null: false
      add :status, :item_status, null: false, default: "active"

      timestamps(type: :utc_datetime_usec)
    end

    create index(:items, [:seller_id])
    create index(:items, [:status])
    create index(:items, [:clothing_size])
    create index(:items, [:category])
    create index(:items, [:updated_at], name: :idx_items_updated_at_desc)

    execute "ALTER TABLE items ADD CONSTRAINT chk_items_price CHECK (price_cents >= 0)",
            "ALTER TABLE items DROP CONSTRAINT chk_items_price"

    valid_sizes_sql = Enum.map_join(@valid_sizes, ", ", &"'#{&1}'")

    execute(
      "ALTER TABLE items ADD CONSTRAINT chk_items_clothing_size CHECK (clothing_size IN (#{valid_sizes_sql}))",
      "ALTER TABLE items DROP CONSTRAINT chk_items_clothing_size"
    )
  end
end
```

- [ ] **Step 5: Criar migration `create_item_photos`**

```bash
mix ecto.gen.migration create_item_photos
```

```elixir
defmodule Api.Repo.Migrations.CreateItemPhotos do
  use Ecto.Migration

  def change do
    create table(:item_photos, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("uuid_generate_v4()")
      add :item_id, references(:items, type: :uuid, on_delete: :delete_all), null: false
      add :url, :text, null: false
      add :position, :smallint, null: false, default: 0

      add :created_at, :utc_datetime_usec, null: false, default: fragment("NOW()")
    end

    create index(:item_photos, [:item_id])
  end
end
```

- [ ] **Step 6: Criar migration `create_notifications`**

```bash
mix ecto.gen.migration create_notifications
```

```elixir
defmodule Api.Repo.Migrations.CreateNotifications do
  use Ecto.Migration

  def change do
    execute "CREATE TYPE notification_type AS ENUM ('growth_prediction', 'new_match', 'system')",
            "DROP TYPE notification_type"

    create table(:notifications, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("uuid_generate_v4()")
      add :user_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :type, :notification_type, null: false
      add :title, :text, null: false
      add :body, :text, null: false
      add :metadata, :map
      add :read_at, :utc_datetime_usec

      add :created_at, :utc_datetime_usec, null: false, default: fragment("NOW()")
    end

    create index(:notifications, [:user_id])
    create index(:notifications, [:created_at], name: :idx_notifications_created_at_desc)

    execute(
      "CREATE INDEX idx_notifications_read_at ON notifications(read_at) WHERE read_at IS NULL",
      "DROP INDEX idx_notifications_read_at"
    )
  end
end
```

- [ ] **Step 7: Criar migration `create_feature_flags`**

```bash
mix ecto.gen.migration create_feature_flags
```

```elixir
defmodule Api.Repo.Migrations.CreateFeatureFlags do
  use Ecto.Migration

  def change do
    create table(:feature_flags, primary_key: false) do
      add :key, :text, primary_key: true
      add :enabled, :boolean, null: false, default: false
      add :updated_at, :utc_datetime_usec, null: false, default: fragment("NOW()")
    end

    execute(
      "INSERT INTO feature_flags (key, enabled) VALUES ('payment_enabled', FALSE)",
      "DELETE FROM feature_flags WHERE key = 'payment_enabled'"
    )
  end
end
```

- [ ] **Step 8: Rodar as migrations**

```bash
cd apps/api
mix ecto.create
mix ecto.migrate
```

Saída esperada: todas as 7 migrations executadas sem erros.

- [ ] **Step 9: Commit**

```bash
cd apps/api
git add priv/repo/migrations/
git commit -m "feat: migrations — todas as tabelas com DDL completo e índices"
```

---

## Task 3 — Schemas Ecto

- [ ] **Step 1: Criar `lib/api/users/user.ex`**

```elixir
defmodule Api.Users.User do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "users" do
    field :email, :string
    field :name, :string
    field :avatar_url, :string
    field :google_id, :string

    has_many :children, Api.Children.Child, foreign_key: :user_id
    has_many :items, Api.Items.Item, foreign_key: :seller_id
    has_many :notifications, Api.Notifications.Notification, foreign_key: :user_id

    timestamps(type: :utc_datetime_usec)
  end

  @required_fields ~w(email name google_id)a
  @optional_fields ~w(avatar_url)a

  def changeset(user, attrs) do
    user
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> validate_format(:email, ~r/@/)
    |> unique_constraint(:email)
    |> unique_constraint(:google_id)
  end

  def upsert_changeset(user, attrs) do
    user
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> validate_format(:email, ~r/@/)
  end
end
```

- [ ] **Step 2: Criar `lib/api/children/child.ex`**

```elixir
defmodule Api.Children.Child do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "children" do
    field :name, :string
    field :birth_date, :date
    field :birth_weight_g, :integer
    field :birth_height_cm, :integer
    field :created_at, :utc_datetime_usec, autogenerate: {DateTime, :utc_now, []}

    belongs_to :user, Api.Users.User
    has_many :measurements, Api.Children.Measurement, foreign_key: :child_id
  end

  @required_fields ~w(name birth_date birth_weight_g birth_height_cm user_id)a

  def changeset(child, attrs) do
    child
    |> cast(attrs, @required_fields)
    |> validate_required(@required_fields)
    |> validate_number(:birth_weight_g, greater_than: 0)
    |> validate_number(:birth_height_cm, greater_than: 0)
    |> assoc_constraint(:user)
  end
end
```

- [ ] **Step 3: Criar `lib/api/children/measurement.ex`**

```elixir
defmodule Api.Children.Measurement do
  use Ecto.Schema
  import Ecto.Changeset

  @valid_sizes ~w(RN P M G GG 1 2 3 4 6 8)

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "child_measurements" do
    field :recorded_at, :utc_datetime_usec
    field :weight_g, :integer
    field :height_cm, :integer
    field :clothing_size, :string

    belongs_to :child, Api.Children.Child
  end

  @required_fields ~w(weight_g height_cm clothing_size child_id)a
  @optional_fields ~w(recorded_at)a

  def changeset(measurement, attrs) do
    measurement
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> validate_inclusion(:clothing_size, @valid_sizes)
    |> validate_number(:weight_g, greater_than: 0)
    |> validate_number(:height_cm, greater_than: 0)
    |> assoc_constraint(:child)
    |> put_recorded_at()
  end

  defp put_recorded_at(changeset) do
    if get_field(changeset, :recorded_at) do
      changeset
    else
      put_change(changeset, :recorded_at, DateTime.utc_now())
    end
  end
end
```

- [ ] **Step 4: Criar `lib/api/items/item.ex`**

```elixir
defmodule Api.Items.Item do
  use Ecto.Schema
  import Ecto.Changeset

  @valid_sizes ~w(RN P M G GG 1 2 3 4 6 8)
  @valid_genders ~w(male female unisex)a
  @valid_conditions ~w(new like_new used)a
  @valid_statuses ~w(active sold paused)a

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "items" do
    field :title, :string
    field :description, :string
    field :category, :string
    field :gender, Ecto.Enum, values: @valid_genders
    field :clothing_size, :string
    field :condition, Ecto.Enum, values: @valid_conditions
    field :price_cents, :integer
    field :status, Ecto.Enum, values: @valid_statuses, default: :active

    belongs_to :seller, Api.Users.User
    has_many :photos, Api.Items.Photo, foreign_key: :item_id

    timestamps(type: :utc_datetime_usec)
  end

  @required_fields ~w(title category gender clothing_size condition price_cents seller_id)a
  @optional_fields ~w(description status)a

  def changeset(item, attrs) do
    item
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> validate_inclusion(:clothing_size, @valid_sizes)
    |> validate_number(:price_cents, greater_than_or_equal_to: 0)
    |> assoc_constraint(:seller)
  end
end
```

- [ ] **Step 5: Criar `lib/api/items/photo.ex`**

```elixir
defmodule Api.Items.Photo do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "item_photos" do
    field :url, :string
    field :position, :integer, default: 0
    field :created_at, :utc_datetime_usec, autogenerate: {DateTime, :utc_now, []}

    belongs_to :item, Api.Items.Item
  end

  @required_fields ~w(url item_id)a
  @optional_fields ~w(position)a

  def changeset(photo, attrs) do
    photo
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> assoc_constraint(:item)
  end
end
```

- [ ] **Step 6: Criar `lib/api/notifications/notification.ex`**

```elixir
defmodule Api.Notifications.Notification do
  use Ecto.Schema
  import Ecto.Changeset

  @valid_types ~w(growth_prediction new_match system)a

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "notifications" do
    field :type, Ecto.Enum, values: @valid_types
    field :title, :string
    field :body, :string
    field :metadata, :map
    field :read_at, :utc_datetime_usec
    field :created_at, :utc_datetime_usec, autogenerate: {DateTime, :utc_now, []}

    belongs_to :user, Api.Users.User
  end

  @required_fields ~w(type title body user_id)a
  @optional_fields ~w(metadata read_at)a

  def changeset(notification, attrs) do
    notification
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> assoc_constraint(:user)
  end
end
```

- [ ] **Step 7: Criar `lib/api/feature_flags/feature_flag.ex`**

```elixir
defmodule Api.FeatureFlags.FeatureFlag do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:key, :string, autogenerate: false}

  schema "feature_flags" do
    field :enabled, :boolean, default: false
    field :updated_at, :utc_datetime_usec
  end

  def changeset(flag, attrs) do
    flag
    |> cast(attrs, [:key, :enabled])
    |> validate_required([:key, :enabled])
  end
end
```

- [ ] **Step 8: Verificar compilação**

```bash
cd apps/api
mix compile
```

Saída esperada: sem erros ou warnings críticos.

- [ ] **Step 9: Commit**

```bash
git add lib/api/
git commit -m "feat: schemas Ecto — User, Child, Measurement, Item, Photo, Notification, FeatureFlag"
```

---

## Task 4 — Auth: Google JWKS + JWT interno

- [ ] **Step 1: Escrever teste `test/api/auth_test.exs`**

```elixir
defmodule Api.AuthTest do
  use ExUnit.Case, async: true

  describe "issue_token/1 + verify_token/1" do
    test "round-trip: token emitido é verificado com sucesso" do
      user_id = Ecto.UUID.generate()
      {:ok, token} = Api.Auth.issue_token(user_id)
      assert {:ok, claims} = Api.Auth.verify_token(token)
      assert claims["user_id"] == user_id
    end

    test "token inválido retorna erro" do
      assert {:error, _reason} = Api.Auth.verify_token("token.invalido.aqui")
    end

    test "token expirado retorna erro" do
      user_id = Ecto.UUID.generate()
      {:ok, token} = Api.Auth.issue_token(user_id, exp_seconds: -1)
      assert {:error, _reason} = Api.Auth.verify_token(token)
    end
  end
end
```

- [ ] **Step 2: Criar `lib/api/auth.ex`**

```elixir
defmodule Api.Auth do
  @moduledoc """
  Autenticação Google (JWKS) e emissão/verificação de JWT interno (JOSE HS256).
  """

  require Logger

  @jwks_url "https://www.googleapis.com/oauth2/v3/certs"
  @jwks_cache_key :google_jwks_cache
  @jwks_ttl_seconds 3600
  @token_ttl_seconds 86_400 * 7  # 7 dias

  # ── JWT interno ──────────────────────────────────────────────────────────────

  @spec issue_token(String.t(), keyword()) :: {:ok, String.t()} | {:error, term()}
  def issue_token(user_id, opts \\ []) do
    exp_seconds = Keyword.get(opts, :exp_seconds, @token_ttl_seconds)
    secret = jwt_secret()

    claims = %{
      "user_id" => user_id,
      "exp" => :os.system_time(:second) + exp_seconds,
      "iat" => :os.system_time(:second)
    }

    jwk = JOSE.JWK.from_oct(secret)
    {_alg, token} = JOSE.JWT.sign(jwk, %{"alg" => "HS256"}, claims) |> JOSE.JWS.compact()
    {:ok, token}
  rescue
    e -> {:error, Exception.message(e)}
  end

  @spec verify_token(String.t()) :: {:ok, map()} | {:error, term()}
  def verify_token(token) when is_binary(token) do
    secret = jwt_secret()
    jwk = JOSE.JWK.from_oct(secret)

    case JOSE.JWT.verify_strict(jwk, ["HS256"], token) do
      {true, %JOSE.JWT{fields: claims}, _jws} ->
        if claims["exp"] >= :os.system_time(:second) do
          {:ok, claims}
        else
          {:error, :token_expired}
        end

      {false, _jwt, _jws} ->
        {:error, :invalid_signature}

      _ ->
        {:error, :invalid_token}
    end
  rescue
    _ -> {:error, :invalid_token}
  end

  # ── Google JWKS ──────────────────────────────────────────────────────────────

  @spec verify_google_id_token(String.t()) :: {:ok, map()} | {:error, term()}
  def verify_google_id_token(id_token) do
    with {:ok, jwks} <- fetch_jwks(),
         {:ok, claims} <- verify_with_jwks(id_token, jwks) do
      validate_google_claims(claims)
    end
  end

  defp verify_with_jwks(id_token, jwks) do
    result =
      Enum.find_value(jwks["keys"] || [], fn key_map ->
        try do
          jwk = JOSE.JWK.from_map(key_map)

          case JOSE.JWT.verify(jwk, id_token) do
            {true, %JOSE.JWT{fields: claims}, _jws} -> {:ok, claims}
            _ -> nil
          end
        rescue
          _ -> nil
        end
      end)

    result || {:error, :invalid_google_token}
  end

  defp validate_google_claims(claims) do
    google_client_id = Application.get_env(:api, :google_client_id)

    cond do
      claims["exp"] < :os.system_time(:second) ->
        {:error, :token_expired}

      google_client_id && claims["aud"] != google_client_id ->
        {:error, :invalid_audience}

      is_nil(claims["sub"]) ->
        {:error, :missing_sub}

      true ->
        {:ok, claims}
    end
  end

  defp fetch_jwks do
    now = :os.system_time(:second)

    case :persistent_term.get(@jwks_cache_key, nil) do
      {jwks, cached_at} when now - cached_at < @jwks_ttl_seconds ->
        {:ok, jwks}

      _ ->
        refresh_jwks()
    end
  end

  defp refresh_jwks do
    case Finch.build(:get, @jwks_url) |> Finch.request(Api.Finch) do
      {:ok, %{status: 200, body: body}} ->
        jwks = Jason.decode!(body)
        :persistent_term.put(@jwks_cache_key, {jwks, :os.system_time(:second)})
        {:ok, jwks}

      {:ok, %{status: status}} ->
        {:error, {:jwks_fetch_failed, status}}

      {:error, reason} ->
        {:error, {:jwks_fetch_failed, reason}}
    end
  end

  defp jwt_secret do
    Application.get_env(:api, :jwt_secret, "dev-secret-change-in-prod")
  end
end
```

- [ ] **Step 3: Adicionar Finch ao `application.ex`**

Atualizar `lib/api/application.ex`:

```elixir
defmodule Api.Application do
  use Application

  @impl true
  def start(_type, _args) do
    port = String.to_integer(System.get_env("PORT", "4000"))

    children = [
      Api.Repo,
      {Finch, name: Api.Finch},
      {Registry, keys: :unique, name: Api.SseRegistry},
      {Oban, Application.fetch_env!(:api, Oban)},
      {Bandit, plug: Api.Router, port: port}
    ]

    opts = [strategy: :one_for_one, name: Api.Supervisor]
    Supervisor.start_link(children, opts)
  end
end
```

- [ ] **Step 4: Rodar teste**

```bash
cd apps/api
mix test test/api/auth_test.exs
```

Saída esperada: 3 testes passando.

- [ ] **Step 5: Commit**

```bash
git add lib/api/auth.ex lib/api/application.ex test/api/auth_test.exs
git commit -m "feat: Auth — Google JWKS + JWT interno HS256 com JOSE"
```

---

## Task 5 — Plug Auth

- [ ] **Step 1: Criar `lib/api/plugs/auth.ex`**

```elixir
defmodule Api.Plugs.Auth do
  @moduledoc """
  Extrai Bearer token do header Authorization, valida com Api.Auth.verify_token/1
  e injeta conn.assigns.current_user_id. Retorna 401 se inválido.
  """

  import Plug.Conn

  def init(opts), do: opts

  def call(conn, _opts) do
    with ["Bearer " <> token] <- get_req_header(conn, "authorization"),
         {:ok, claims} <- Api.Auth.verify_token(token) do
      assign(conn, :current_user_id, claims["user_id"])
    else
      _ ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(401, Jason.encode!(%{error: "unauthorized"}))
        |> halt()
    end
  end
end
```

- [ ] **Step 2: Criar `lib/api/plugs/internal_key.ex`**

```elixir
defmodule Api.Plugs.InternalKey do
  @moduledoc """
  Verifica o header x-internal-key contra config :api, :internal_api_key.
  Retorna 403 se ausente ou inválido.
  """

  import Plug.Conn

  def init(opts), do: opts

  def call(conn, _opts) do
    expected = Application.get_env(:api, :internal_api_key, "dev-internal-key")

    case get_req_header(conn, "x-internal-key") do
      [^expected] ->
        conn

      _ ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(403, Jason.encode!(%{error: "forbidden"}))
        |> halt()
    end
  end
end
```

- [ ] **Step 3: Commit**

```bash
git add lib/api/plugs/
git commit -m "feat: Plugs Auth e InternalKey"
```

---

## Task 6 — POST /auth/google

- [ ] **Step 1: Escrever teste `test/api/auth_controller_test.exs`**

```elixir
defmodule Api.AuthControllerTest do
  use Api.ConnCase

  describe "POST /auth/google" do
    test "retorna 400 quando code ausente" do
      conn = conn(:post, "/auth/google", Jason.encode!(%{}))
      conn = conn |> put_req_header("content-type", "application/json")
      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 400
    end

    test "retorna 401 quando id_token inválido" do
      conn = conn(:post, "/auth/google", Jason.encode!(%{code: "invalid_token"}))
      conn = conn |> put_req_header("content-type", "application/json")
      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 401
    end
  end
end
```

- [ ] **Step 2: Criar contexto `lib/api/users/users.ex`**

```elixir
defmodule Api.Users do
  import Ecto.Query
  alias Api.Repo
  alias Api.Users.User

  @spec find_or_create_by_google(map()) :: {:ok, User.t()} | {:error, Ecto.Changeset.t()}
  def find_or_create_by_google(%{"sub" => google_id, "email" => email, "name" => name} = claims) do
    avatar_url = Map.get(claims, "picture")

    case Repo.get_by(User, google_id: google_id) do
      nil ->
        %User{}
        |> User.changeset(%{
          google_id: google_id,
          email: email,
          name: name,
          avatar_url: avatar_url
        })
        |> Repo.insert()

      user ->
        {:ok, user}
    end
  end

  def find_or_create_by_google(_), do: {:error, :invalid_claims}

  @spec get_user(String.t()) :: User.t() | nil
  def get_user(id), do: Repo.get(User, id)
end
```

- [ ] **Step 3: Adicionar rota ao `router.ex`**

Atualizar `lib/api/router.ex`:

```elixir
defmodule Api.Router do
  use Plug.Router

  plug Plug.Logger
  plug :match
  plug Plug.Parsers,
    parsers: [:json, :multipart],
    pass: ["*/*"],
    json_decoder: Jason,
    multipart_to_params: true,
    length: 5_000_000
  plug :dispatch

  # ── Health ───────────────────────────────────────────────────────────────────

  get "/health" do
    send_resp(conn, 200, Jason.encode!(%{status: "ok"}))
  end

  # ── Auth ─────────────────────────────────────────────────────────────────────

  post "/auth/google" do
    case conn.body_params do
      %{"code" => id_token} when is_binary(id_token) and id_token != "" ->
        with {:ok, claims} <- Api.Auth.verify_google_id_token(id_token),
             {:ok, user} <- Api.Users.find_or_create_by_google(claims),
             {:ok, token} <- Api.Auth.issue_token(user.id) do
          conn
          |> put_resp_content_type("application/json")
          |> send_resp(200, Jason.encode!(%{
            token: token,
            user: user_dto(user)
          }))
        else
          {:error, :invalid_google_token} ->
            conn |> put_resp_content_type("application/json") |> send_resp(401, Jason.encode!(%{error: "invalid google token"}))

          {:error, :token_expired} ->
            conn |> put_resp_content_type("application/json") |> send_resp(401, Jason.encode!(%{error: "token expired"}))

          {:error, _reason} ->
            conn |> put_resp_content_type("application/json") |> send_resp(500, Jason.encode!(%{error: "internal error"}))
        end

      _ ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(400, Jason.encode!(%{error: "code is required"}))
    end
  end

  # ── Feature Flags ─────────────────────────────────────────────────────────

  get "/api/feature-flags" do
    flags = Api.FeatureFlags.all_flags()
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(200, Jason.encode!(%{flags: flags}))
  end

  # ── Autenticadas ──────────────────────────────────────────────────────────

  forward "/catalog",      to: Api.Routers.Catalog
  forward "/items",        to: Api.Routers.Items
  forward "/children",     to: Api.Routers.Children
  forward "/notifications",to: Api.Routers.Notifications
  forward "/agent",        to: Api.Routers.Agent
  forward "/sse",          to: Api.Routers.Sse

  # ── Internal ──────────────────────────────────────────────────────────────

  forward "/internal",     to: Api.Routers.Internal

  match _ do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(404, Jason.encode!(%{error: "not found"}))
  end

  # ── DTOs ──────────────────────────────────────────────────────────────────

  defp user_dto(user) do
    %{
      id: user.id,
      email: user.email,
      name: user.name,
      avatar_url: user.avatar_url
    }
  end
end
```

- [ ] **Step 4: Commit**

```bash
git add lib/api/ test/api/auth_controller_test.exs
git commit -m "feat: POST /auth/google — Google JWKS + upsert usuário + JWT"
```

---

## Task 7 — GET /api/feature-flags

- [ ] **Step 1: Escrever teste `test/api/feature_flags_test.exs`**

```elixir
defmodule Api.FeatureFlagsTest do
  use Api.ConnCase

  describe "GET /api/feature-flags" do
    test "retorna flags com payment_enabled = false por padrão" do
      conn = conn(:get, "/api/feature-flags")
      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 200
      body = Jason.decode!(response.resp_body)
      assert %{"flags" => %{"payment_enabled" => false}} = body
    end
  end
end
```

- [ ] **Step 2: Criar `lib/api/feature_flags/feature_flags.ex`**

```elixir
defmodule Api.FeatureFlags do
  import Ecto.Query
  alias Api.Repo
  alias Api.FeatureFlags.FeatureFlag

  @spec all_flags() :: map()
  def all_flags do
    Repo.all(FeatureFlag)
    |> Map.new(fn %{key: key, enabled: enabled} -> {key, enabled} end)
  end

  @spec get_flag(String.t()) :: boolean()
  def get_flag(key) do
    case Repo.get(FeatureFlag, key) do
      nil -> false
      flag -> flag.enabled
    end
  end
end
```

- [ ] **Step 3: Rodar teste**

```bash
cd apps/api
mix test test/api/feature_flags_test.exs
```

- [ ] **Step 4: Commit**

```bash
git add lib/api/feature_flags/ test/api/feature_flags_test.exs
git commit -m "feat: GET /api/feature-flags — lê tabela feature_flags do banco"
```

---

## Task 8 — Items CRUD

- [ ] **Step 1: Escrever testes `test/api/items_test.exs`**

```elixir
defmodule Api.ItemsTest do
  use Api.ConnCase

  setup do
    user = insert(:user)
    {:ok, token} = Api.Auth.issue_token(user.id)
    {:ok, user: user, token: token}
  end

  describe "POST /items" do
    test "cria item com campos válidos", %{user: _user, token: token} do
      conn =
        conn(:post, "/items", Jason.encode!(%{
          title: "Body manga curta",
          category: "body",
          gender: "unisex",
          clothing_size: "M",
          condition: "like_new",
          price_cents: 3500
        }))
        |> put_req_header("content-type", "application/json")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 201
      body = Jason.decode!(response.resp_body)
      assert body["item"]["title"] == "Body manga curta"
    end

    test "retorna 401 sem token" do
      conn = conn(:post, "/items", Jason.encode!(%{title: "test"}))
             |> put_req_header("content-type", "application/json")
      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 401
    end
  end

  describe "GET /items/:id" do
    test "retorna item com fotos e seller", %{user: user, token: token} do
      item = insert(:item, seller: user)
      insert(:photo, item: item, position: 0)

      conn =
        conn(:get, "/items/#{item.id}")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 200
      body = Jason.decode!(response.resp_body)
      assert body["item"]["id"] == item.id
      assert length(body["item"]["photos"]) == 1
    end

    test "retorna 404 para item inexistente", %{token: token} do
      conn =
        conn(:get, "/items/#{Ecto.UUID.generate()}")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 404
    end
  end

  describe "DELETE /items/:id" do
    test "remove item do próprio usuário", %{user: user, token: token} do
      item = insert(:item, seller: user)

      conn =
        conn(:delete, "/items/#{item.id}")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 204
    end

    test "retorna 403 ao tentar remover item de outro usuário", %{token: token} do
      other_item = insert(:item)

      conn =
        conn(:delete, "/items/#{other_item.id}")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 403
    end
  end
end
```

- [ ] **Step 2: Criar `lib/api/storage.ex`**

```elixir
defmodule Api.Storage do
  @moduledoc """
  Upload de arquivos para S3/R2 via ExAws. Retorna URL pública.
  """

  @max_file_size 5_000_000
  @allowed_types ~w(image/jpeg image/png image/webp)

  @spec upload(map()) :: {:ok, String.t()} | {:error, term()}
  def upload(%{filename: filename, content_type: content_type, path: path}) do
    with :ok <- validate_content_type(content_type),
         :ok <- validate_file_size(path),
         {:ok, url} <- do_upload(filename, content_type, path) do
      {:ok, url}
    end
  end

  defp validate_content_type(content_type) do
    if content_type in @allowed_types do
      :ok
    else
      {:error, {:invalid_content_type, content_type}}
    end
  end

  defp validate_file_size(path) do
    case File.stat(path) do
      {:ok, %{size: size}} when size <= @max_file_size -> :ok
      {:ok, %{size: size}} -> {:error, {:file_too_large, size}}
      {:error, reason} -> {:error, reason}
    end
  end

  defp do_upload(filename, content_type, path) do
    bucket = Application.get_env(:api, :s3_bucket, "babyclothes-dev")
    key = "uploads/#{Ecto.UUID.generate()}/#{filename}"

    {:ok, file_content} = File.read(path)

    operation =
      ExAws.S3.put_object(bucket, key, file_content,
        content_type: content_type,
        acl: :public_read
      )

    case ExAws.request(operation) do
      {:ok, _} ->
        region = Application.get_env(:api, :s3_region, "auto")
        endpoint = Application.get_env(:api, :s3_endpoint_url)
        url = if endpoint, do: "#{endpoint}/#{bucket}/#{key}", else: "https://#{bucket}.s3.#{region}.amazonaws.com/#{key}"
        {:ok, url}

      {:error, reason} ->
        {:error, reason}
    end
  end
end
```

- [ ] **Step 3: Criar `lib/api/items/items.ex`**

```elixir
defmodule Api.Items do
  import Ecto.Query
  alias Api.Repo
  alias Api.Items.{Item, Photo}

  @spec create_item(map(), String.t(), list(map())) :: {:ok, Item.t()} | {:error, term()}
  def create_item(attrs, seller_id, photo_files \\ []) do
    Repo.transaction(fn ->
      item_attrs = Map.merge(attrs, %{"seller_id" => seller_id})

      item =
        %Item{}
        |> Item.changeset(item_attrs)
        |> Repo.insert!()

      photos =
        photo_files
        |> Enum.take(5)
        |> Enum.with_index()
        |> Enum.map(fn {file, position} ->
          case Api.Storage.upload(file) do
            {:ok, url} ->
              %Photo{}
              |> Photo.changeset(%{item_id: item.id, url: url, position: position})
              |> Repo.insert!()

            {:error, reason} ->
              Repo.rollback(reason)
          end
        end)

      %{item | photos: photos}
    end)
  end

  @spec get_item_with_details(String.t()) :: Item.t() | nil
  def get_item_with_details(id) do
    Item
    |> where([i], i.id == ^id)
    |> preload([:photos, :seller])
    |> Repo.one()
  end

  @spec delete_item(String.t(), String.t()) :: :ok | {:error, :not_found | :forbidden}
  def delete_item(item_id, current_user_id) do
    case Repo.get(Item, item_id) do
      nil ->
        {:error, :not_found}

      %Item{seller_id: ^current_user_id} = item ->
        Repo.delete!(item)
        :ok

      _item ->
        {:error, :forbidden}
    end
  end

  @spec list_catalog(map()) :: {list(Item.t()), integer()}
  def list_catalog(params) do
    page = Map.get(params, "page", "1") |> parse_int(1)
    limit = Map.get(params, "limit", "20") |> parse_int(20) |> min(100)
    offset = (page - 1) * limit

    base_query =
      from i in Item,
        where: i.status == :active,
        preload: [:photos, :seller],
        order_by: [desc: i.updated_at]

    filtered_query =
      base_query
      |> maybe_filter(:clothing_size, Map.get(params, "size"))
      |> maybe_filter(:category, Map.get(params, "category"))
      |> maybe_filter_enum(:gender, Map.get(params, "gender"))
      |> maybe_filter_enum(:condition, Map.get(params, "condition"))

    total = Repo.aggregate(filtered_query, :count, :id)

    items =
      filtered_query
      |> limit(^limit)
      |> offset(^offset)
      |> Repo.all()

    {items, total}
  end

  defp maybe_filter(query, _field, nil), do: query
  defp maybe_filter(query, field, value), do: where(query, [i], field(i, ^field) == ^value)

  defp maybe_filter_enum(query, _field, nil), do: query
  defp maybe_filter_enum(query, field, value) do
    atom_val = String.to_existing_atom(value)
    where(query, [i], field(i, ^field) == ^atom_val)
  rescue
    _ -> query
  end

  defp parse_int(val, default) when is_binary(val) do
    case Integer.parse(val) do
      {n, ""} when n > 0 -> n
      _ -> default
    end
  end
  defp parse_int(val, _default) when is_integer(val) and val > 0, do: val
  defp parse_int(_, default), do: default
end
```

- [ ] **Step 4: Criar `lib/api/routers/items.ex`**

```elixir
defmodule Api.Routers.Items do
  use Plug.Router

  plug Api.Plugs.Auth
  plug :match
  plug :dispatch

  post "/" do
    %{body_params: params, assigns: %{current_user_id: user_id}} = conn

    photo_files =
      conn.body_params
      |> Map.get("photos", [])
      |> List.wrap()
      |> Enum.filter(&is_map/1)

    item_attrs = Map.drop(params, ["photos"])

    case Api.Items.create_item(item_attrs, user_id, photo_files) do
      {:ok, item} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(201, Jason.encode!(%{item: item_dto(item)}))

      {:error, %Ecto.Changeset{} = cs} ->
        errors = format_errors(cs)
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(422, Jason.encode!(%{errors: errors}))

      {:error, {:invalid_content_type, _}} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(422, Jason.encode!(%{error: "invalid file type — only jpeg, png, webp allowed"}))

      {:error, {:file_too_large, _}} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(422, Jason.encode!(%{error: "file too large — max 5MB per photo"}))

      {:error, _reason} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(500, Jason.encode!(%{error: "internal error"}))
    end
  end

  get "/:id" do
    case Api.Items.get_item_with_details(id) do
      nil ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(404, Jason.encode!(%{error: "item not found"}))

      item ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(200, Jason.encode!(%{item: item_dto(item)}))
    end
  end

  delete "/:id" do
    case Api.Items.delete_item(id, conn.assigns.current_user_id) do
      :ok ->
        send_resp(conn, 204, "")

      {:error, :not_found} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(404, Jason.encode!(%{error: "item not found"}))

      {:error, :forbidden} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(403, Jason.encode!(%{error: "forbidden"}))
    end
  end

  match _ do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(404, Jason.encode!(%{error: "not found"}))
  end

  defp item_dto(item) do
    %{
      id: item.id,
      title: item.title,
      description: item.description,
      category: item.category,
      gender: item.gender,
      clothing_size: item.clothing_size,
      condition: item.condition,
      price_cents: item.price_cents,
      status: item.status,
      seller: seller_dto(item.seller),
      photos: Enum.map(item.photos, &photo_dto/1),
      created_at: item.inserted_at,
      updated_at: item.updated_at
    }
  end

  defp seller_dto(nil), do: nil
  defp seller_dto(user), do: %{id: user.id, name: user.name, avatar_url: user.avatar_url}

  defp photo_dto(photo), do: %{id: photo.id, url: photo.url, position: photo.position}

  defp format_errors(changeset) do
    Ecto.Changeset.traverse_errors(changeset, fn {msg, opts} ->
      Enum.reduce(opts, msg, fn {key, value}, acc ->
        String.replace(acc, "%{#{key}}", to_string(value))
      end)
    end)
  end
end
```

- [ ] **Step 5: Rodar testes**

```bash
cd apps/api
mix test test/api/items_test.exs
```

- [ ] **Step 6: Commit**

```bash
git add lib/api/items/ lib/api/routers/items.ex lib/api/storage.ex test/api/items_test.exs
git commit -m "feat: Items CRUD — POST/GET/DELETE /items com upload S3"
```

---

## Task 9 — GET /catalog

- [ ] **Step 1: Escrever teste `test/api/catalog_test.exs`**

```elixir
defmodule Api.CatalogTest do
  use Api.ConnCase

  setup do
    user = insert(:user)
    {:ok, token} = Api.Auth.issue_token(user.id)
    insert(:item, clothing_size: "M", gender: :unisex, status: :active)
    insert(:item, clothing_size: "P", gender: :female, status: :active)
    insert(:item, clothing_size: "M", gender: :male, status: :sold)
    {:ok, token: token}
  end

  test "lista apenas itens ativos", %{token: token} do
    conn =
      conn(:get, "/catalog")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 200
    body = Jason.decode!(response.resp_body)
    assert body["total"] == 2
    assert length(body["items"]) == 2
  end

  test "filtra por size", %{token: token} do
    conn =
      conn(:get, "/catalog?size=P")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    body = Jason.decode!(response.resp_body)
    assert body["total"] == 1
    assert hd(body["items"])["clothing_size"] == "P"
  end

  test "filtra por gender", %{token: token} do
    conn =
      conn(:get, "/catalog?gender=unisex")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    body = Jason.decode!(response.resp_body)
    assert body["total"] == 1
  end

  test "paginação funciona", %{token: token} do
    conn =
      conn(:get, "/catalog?page=1&limit=1")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    body = Jason.decode!(response.resp_body)
    assert length(body["items"]) == 1
    assert body["total"] == 2
  end
end
```

- [ ] **Step 2: Criar `lib/api/routers/catalog.ex`**

```elixir
defmodule Api.Routers.Catalog do
  use Plug.Router

  plug Api.Plugs.Auth
  plug :match
  plug :dispatch

  get "/" do
    params = conn.query_params
    {items, total} = Api.Items.list_catalog(params)

    conn
    |> put_resp_content_type("application/json")
    |> send_resp(200, Jason.encode!(%{
      items: Enum.map(items, &item_dto/1),
      total: total
    }))
  end

  match _ do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(404, Jason.encode!(%{error: "not found"}))
  end

  defp item_dto(item) do
    %{
      id: item.id,
      title: item.title,
      category: item.category,
      gender: item.gender,
      clothing_size: item.clothing_size,
      condition: item.condition,
      price_cents: item.price_cents,
      status: item.status,
      seller: seller_dto(item.seller),
      photos: Enum.map(item.photos, &%{id: &1.id, url: &1.url, position: &1.position}),
      created_at: item.inserted_at,
      updated_at: item.updated_at
    }
  end

  defp seller_dto(nil), do: nil
  defp seller_dto(user), do: %{id: user.id, name: user.name, avatar_url: user.avatar_url}
end
```

- [ ] **Step 3: Rodar testes**

```bash
cd apps/api
mix test test/api/catalog_test.exs
```

- [ ] **Step 4: Commit**

```bash
git add lib/api/routers/catalog.ex test/api/catalog_test.exs
git commit -m "feat: GET /catalog — filtros por size/category/gender/condition, paginação"
```

---

## Task 10 — Children

- [ ] **Step 1: Escrever teste `test/api/children_test.exs`**

```elixir
defmodule Api.ChildrenTest do
  use Api.ConnCase

  setup do
    user = insert(:user)
    {:ok, token} = Api.Auth.issue_token(user.id)
    {:ok, user: user, token: token}
  end

  describe "POST /children" do
    test "cria criança com dados válidos", %{token: token} do
      conn =
        conn(:post, "/children", Jason.encode!(%{
          name: "Sofia",
          birth_date: "2023-03-10",
          birth_weight_g: 3200,
          birth_height_cm: 50
        }))
        |> put_req_header("content-type", "application/json")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 201
      body = Jason.decode!(response.resp_body)
      assert body["child"]["name"] == "Sofia"
    end
  end

  describe "GET /children" do
    test "lista crianças do usuário autenticado", %{user: user, token: token} do
      insert(:child, user: user)
      insert(:child, user: user)
      insert(:child)  # de outro usuário

      conn =
        conn(:get, "/children")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 200
      body = Jason.decode!(response.resp_body)
      assert length(body["children"]) == 2
    end
  end

  describe "POST /children/:id/measurements" do
    test "adiciona medição à criança", %{user: user, token: token} do
      child = insert(:child, user: user)

      conn =
        conn(:post, "/children/#{child.id}/measurements", Jason.encode!(%{
          weight_g: 6000,
          height_cm: 65,
          clothing_size: "M"
        }))
        |> put_req_header("content-type", "application/json")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 201
      body = Jason.decode!(response.resp_body)
      assert body["measurement"]["clothing_size"] == "M"
    end

    test "retorna 403 para criança de outro usuário", %{token: token} do
      other_child = insert(:child)

      conn =
        conn(:post, "/children/#{other_child.id}/measurements", Jason.encode!(%{
          weight_g: 6000,
          height_cm: 65,
          clothing_size: "M"
        }))
        |> put_req_header("content-type", "application/json")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 403
    end
  end
end
```

- [ ] **Step 2: Criar `lib/api/children/children.ex`**

```elixir
defmodule Api.Children do
  import Ecto.Query
  alias Api.Repo
  alias Api.Children.{Child, Measurement}

  @spec create_child(map(), String.t()) :: {:ok, Child.t()} | {:error, Ecto.Changeset.t()}
  def create_child(attrs, user_id) do
    %Child{}
    |> Child.changeset(Map.put(attrs, "user_id", user_id))
    |> Repo.insert()
  end

  @spec list_children(String.t()) :: list(Child.t())
  def list_children(user_id) do
    Child
    |> where([c], c.user_id == ^user_id)
    |> order_by([c], asc: c.created_at)
    |> Repo.all()
  end

  @spec get_child(String.t()) :: Child.t() | nil
  def get_child(id), do: Repo.get(Child, id)

  @spec add_measurement(String.t(), map(), String.t()) ::
          {:ok, Measurement.t()} | {:error, :not_found | :forbidden | Ecto.Changeset.t()}
  def add_measurement(child_id, attrs, user_id) do
    case Repo.get(Child, child_id) do
      nil ->
        {:error, :not_found}

      %Child{user_id: ^user_id} = child ->
        %Measurement{}
        |> Measurement.changeset(Map.put(attrs, "child_id", child.id))
        |> Repo.insert()

      _child ->
        {:error, :forbidden}
    end
  end
end
```

- [ ] **Step 3: Criar `lib/api/routers/children.ex`**

```elixir
defmodule Api.Routers.Children do
  use Plug.Router

  plug Api.Plugs.Auth
  plug :match
  plug :dispatch

  post "/" do
    %{body_params: params, assigns: %{current_user_id: user_id}} = conn

    case Api.Children.create_child(params, user_id) do
      {:ok, child} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(201, Jason.encode!(%{child: child_dto(child)}))

      {:error, cs} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(422, Jason.encode!(%{errors: format_errors(cs)}))
    end
  end

  get "/" do
    children = Api.Children.list_children(conn.assigns.current_user_id)

    conn
    |> put_resp_content_type("application/json")
    |> send_resp(200, Jason.encode!(%{children: Enum.map(children, &child_dto/1)}))
  end

  post "/:child_id/measurements" do
    %{body_params: params, assigns: %{current_user_id: user_id}} = conn

    case Api.Children.add_measurement(child_id, params, user_id) do
      {:ok, measurement} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(201, Jason.encode!(%{measurement: measurement_dto(measurement)}))

      {:error, :not_found} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(404, Jason.encode!(%{error: "child not found"}))

      {:error, :forbidden} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(403, Jason.encode!(%{error: "forbidden"}))

      {:error, cs} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(422, Jason.encode!(%{errors: format_errors(cs)}))
    end
  end

  match _ do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(404, Jason.encode!(%{error: "not found"}))
  end

  defp child_dto(child) do
    %{
      id: child.id,
      user_id: child.user_id,
      name: child.name,
      birth_date: child.birth_date,
      birth_weight_g: child.birth_weight_g,
      birth_height_cm: child.birth_height_cm,
      created_at: child.created_at
    }
  end

  defp measurement_dto(m) do
    %{
      id: m.id,
      child_id: m.child_id,
      recorded_at: m.recorded_at,
      weight_g: m.weight_g,
      height_cm: m.height_cm,
      clothing_size: m.clothing_size
    }
  end

  defp format_errors(changeset) do
    Ecto.Changeset.traverse_errors(changeset, fn {msg, opts} ->
      Enum.reduce(opts, msg, fn {key, value}, acc ->
        String.replace(acc, "%{#{key}}", to_string(value))
      end)
    end)
  end
end
```

- [ ] **Step 4: Rodar testes**

```bash
cd apps/api
mix test test/api/children_test.exs
```

- [ ] **Step 5: Commit**

```bash
git add lib/api/children/ lib/api/routers/children.ex test/api/children_test.exs
git commit -m "feat: Children — POST/GET /children, POST /children/:id/measurements"
```

---

## Task 11 — Notifications

- [ ] **Step 1: Escrever teste `test/api/notifications_test.exs`**

```elixir
defmodule Api.NotificationsTest do
  use Api.ConnCase

  setup do
    user = insert(:user)
    {:ok, token} = Api.Auth.issue_token(user.id)
    {:ok, user: user, token: token}
  end

  describe "GET /notifications" do
    test "lista notificações do usuário", %{user: user, token: token} do
      insert(:notification, user: user)
      insert(:notification, user: user)
      insert(:notification)  # de outro usuário

      conn =
        conn(:get, "/notifications")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 200
      body = Jason.decode!(response.resp_body)
      assert length(body["notifications"]) == 2
    end
  end

  describe "PATCH /notifications/:id/read" do
    test "marca notificação como lida", %{user: user, token: token} do
      notif = insert(:notification, user: user, read_at: nil)

      conn =
        conn(:patch, "/notifications/#{notif.id}/read")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 200
      body = Jason.decode!(response.resp_body)
      assert body["notification"]["read_at"] != nil
    end

    test "retorna 403 para notificação de outro usuário", %{token: token} do
      other_notif = insert(:notification)

      conn =
        conn(:patch, "/notifications/#{other_notif.id}/read")
        |> put_req_header("authorization", "Bearer #{token}")

      response = Api.Router.call(conn, Api.Router.init([]))
      assert response.status == 403
    end
  end
end
```

- [ ] **Step 2: Criar `lib/api/notifications/notifications.ex`**

```elixir
defmodule Api.Notifications do
  import Ecto.Query
  alias Api.Repo
  alias Api.Notifications.Notification

  @spec list_notifications(String.t()) :: list(Notification.t())
  def list_notifications(user_id) do
    Notification
    |> where([n], n.user_id == ^user_id)
    |> order_by([n], desc: n.created_at)
    |> Repo.all()
  end

  @spec mark_as_read(String.t(), String.t()) ::
          {:ok, Notification.t()} | {:error, :not_found | :forbidden}
  def mark_as_read(notification_id, user_id) do
    case Repo.get(Notification, notification_id) do
      nil ->
        {:error, :not_found}

      %Notification{user_id: ^user_id} = notif ->
        notif
        |> Ecto.Changeset.change(read_at: DateTime.utc_now())
        |> Repo.update()

      _notif ->
        {:error, :forbidden}
    end
  end

  @spec create_and_push(String.t(), map()) :: {:ok, Notification.t()} | {:error, term()}
  def create_and_push(user_id, attrs) do
    with {:ok, notif} <- create(user_id, attrs) do
      push(user_id, notif)
      {:ok, notif}
    end
  end

  @spec create(String.t(), map()) :: {:ok, Notification.t()} | {:error, Ecto.Changeset.t()}
  def create(user_id, attrs) do
    %Notification{}
    |> Notification.changeset(Map.put(attrs, "user_id", user_id))
    |> Repo.insert()
  end

  @spec push(String.t(), Notification.t()) :: :ok
  def push(user_id, notification) do
    key = {:sse, user_id}

    case Registry.lookup(Api.SseRegistry, key) do
      [{pid, _}] ->
        send(pid, {:push, notification})

      [] ->
        :ok
    end
  end
end
```

- [ ] **Step 3: Criar `lib/api/routers/notifications.ex`**

```elixir
defmodule Api.Routers.Notifications do
  use Plug.Router

  plug Api.Plugs.Auth
  plug :match
  plug :dispatch

  get "/" do
    notifications = Api.Notifications.list_notifications(conn.assigns.current_user_id)

    conn
    |> put_resp_content_type("application/json")
    |> send_resp(200, Jason.encode!(%{
      notifications: Enum.map(notifications, &notification_dto/1)
    }))
  end

  patch "/:id/read" do
    case Api.Notifications.mark_as_read(id, conn.assigns.current_user_id) do
      {:ok, notif} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(200, Jason.encode!(%{notification: notification_dto(notif)}))

      {:error, :not_found} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(404, Jason.encode!(%{error: "notification not found"}))

      {:error, :forbidden} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(403, Jason.encode!(%{error: "forbidden"}))
    end
  end

  match _ do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(404, Jason.encode!(%{error: "not found"}))
  end

  defp notification_dto(n) do
    %{
      id: n.id,
      user_id: n.user_id,
      type: n.type,
      title: n.title,
      body: n.body,
      metadata: n.metadata,
      read_at: n.read_at,
      created_at: n.created_at
    }
  end
end
```

- [ ] **Step 4: Rodar testes**

```bash
cd apps/api
mix test test/api/notifications_test.exs
```

- [ ] **Step 5: Commit**

```bash
git add lib/api/notifications/ lib/api/routers/notifications.ex test/api/notifications_test.exs
git commit -m "feat: Notifications — GET /notifications, PATCH /notifications/:id/read, push via Registry"
```

---

## Task 12 — gRPC client

- [ ] **Step 1: Copiar proto para priv/**

```bash
cp /proto/agent.proto apps/api/priv/proto/agent.proto
```

Ou, se executando de dentro de `apps/api`:

```bash
mkdir -p priv/proto
cp ../../proto/agent.proto priv/proto/agent.proto
```

- [ ] **Step 2: Criar `lib/api/agent_client.ex`**

```elixir
defmodule Api.AgentClient do
  @moduledoc """
  Cliente gRPC para o serviço AgentService (apps/agents).
  Carrega o proto de priv/proto/agent.proto.
  """

  @proto_path :code.priv_dir(:api) |> Path.join("proto/agent.proto")

  defp channel do
    url = Application.get_env(:api, :grpc_agent_url, "localhost:50051")
    {:ok, channel} = GRPC.Stub.connect(url)
    channel
  end

  @spec chat(map(), map()) :: {:ok, Enumerable.t()} | {:error, term()}
  def chat(request, _opts \\ []) do
    channel = channel()

    stub = build_stub()

    stream = stub.chat(channel, build_chat_request(request))
    {:ok, stream}
  rescue
    e -> {:error, Exception.message(e)}
  end

  @spec predict_growth(map()) :: {:ok, map()} | {:error, term()}
  def predict_growth(request) do
    channel = channel()
    stub = build_stub()

    grpc_request = %{
      user_id: request.user_id,
      child_id: request.child_id,
      birth_weight: request.birth_weight,
      birth_height: request.birth_height,
      measurements: Enum.map(request.measurements || [], &measurement_to_proto/1)
    }

    case stub.predict_growth(channel, grpc_request) do
      {:ok, response} ->
        {:ok, %{next_size: response.next_size, days_until: response.days_until}}

      {:error, reason} ->
        {:error, reason}
    end
  rescue
    e -> {:error, Exception.message(e)}
  end

  defp build_stub do
    # Carrega o módulo gerado pelo protobuf
    # Na ausência de geração de código, usamos GRPC diretamente
    Application.get_env(:api, :grpc_stub, Api.Agent.AgentServiceStub)
  end

  defp build_chat_request(request) do
    %{
      user_id: request.user_id || "",
      child_id: request.child_id || "",
      message: request.message || "",
      context: build_child_context(request.context)
    }
  end

  defp build_child_context(nil), do: nil
  defp build_child_context(ctx) do
    %{
      name: ctx.name || "",
      birth_date: ctx.birth_date || "",
      current_size: ctx.current_size || "",
      last_measurement: measurement_to_proto(ctx.last_measurement),
      history: Enum.map(ctx.history || [], &measurement_to_proto/1)
    }
  end

  defp measurement_to_proto(nil), do: nil
  defp measurement_to_proto(m) do
    %{
      recorded_at: to_string(m.recorded_at),
      weight_g: m.weight_g || 0,
      height_cm: m.height_cm || 0,
      clothing_size: m.clothing_size || ""
    }
  end
end
```

- [ ] **Step 3: Adicionar módulo stub gerado ao `mix.exs`**

O `:grpc` library usa protobuf compilado. Adicionar ao `mix.exs` a task de geração:

```elixir
# Em mix.exs, na seção aliases:
defp aliases do
  [
    "proto.gen": ["run -e 'Api.ProtoGen.run()'"]
  ]
end
```

Criar `lib/api/proto_gen.ex` para compilar o proto:

```elixir
defmodule Api.ProtoGen do
  def run do
    proto_path = Path.join(:code.priv_dir(:api), "proto/agent.proto")
    out_dir = "lib/api/proto"

    File.mkdir_p!(out_dir)

    System.cmd("protoc", [
      "--proto_path=#{Path.dirname(proto_path)}",
      "--elixir_out=#{out_dir}",
      "--grpc_out=#{out_dir}",
      proto_path
    ])
  end
end
```

> **Nota:** Em ambiente Docker, o `protoc` está disponível (instalado no Dockerfile). Localmente: `brew install protobuf`.
> O stub gerado será `lib/api/proto/agent_pb.ex` e `lib/api/proto/agent_services_pb.ex`.
> O módulo do stub é `Agent.AgentServiceStub`.

- [ ] **Step 4: Commit**

```bash
git add lib/api/agent_client.ex lib/api/proto_gen.ex priv/proto/
git commit -m "feat: AgentClient — gRPC stub para chat (streaming) e predict_growth (unary)"
```

---

## Task 13 — POST /agent/chat → SSE

- [ ] **Step 1: Criar `lib/api/routers/agent.ex`**

```elixir
defmodule Api.Routers.Agent do
  use Plug.Router
  import Plug.Conn

  plug Api.Plugs.Auth
  plug :match
  plug :dispatch

  post "/chat" do
    %{body_params: params, assigns: %{current_user_id: user_id}} = conn
    child_id = params["child_id"]
    message = params["message"]

    if is_nil(child_id) or is_nil(message) do
      conn
      |> put_resp_content_type("application/json")
      |> send_resp(400, Jason.encode!(%{error: "child_id and message are required"}))
    else
      with child when not is_nil(child) <- Api.Children.get_child(child_id),
           measurements <- get_measurements(child_id),
           context <- build_child_context(child, measurements),
           {:ok, stream} <- Api.AgentClient.chat(%{
             user_id: user_id,
             child_id: child_id,
             message: message,
             context: context
           }) do
        conn =
          conn
          |> put_resp_header("content-type", "text/event-stream")
          |> put_resp_header("cache-control", "no-cache")
          |> put_resp_header("connection", "keep-alive")
          |> send_chunked(200)

        Enum.reduce_while(stream, conn, fn chunk, conn ->
          data = "data: #{Jason.encode!(chunk)}\n\n"

          case chunk(conn, data) do
            {:ok, conn} -> {:cont, conn}
            {:error, _reason} -> {:halt, conn}
          end
        end)
      else
        nil ->
          conn
          |> put_resp_content_type("application/json")
          |> send_resp(404, Jason.encode!(%{error: "child not found"}))

        {:error, reason} ->
          conn
          |> put_resp_content_type("application/json")
          |> send_resp(500, Jason.encode!(%{error: to_string(reason)}))
      end
    end
  end

  match _ do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(404, Jason.encode!(%{error: "not found"}))
  end

  defp get_measurements(child_id) do
    import Ecto.Query
    Api.Children.Measurement
    |> where([m], m.child_id == ^child_id)
    |> order_by([m], desc: m.recorded_at)
    |> Api.Repo.all()
  end

  defp build_child_context(child, measurements) do
    last = List.first(measurements)

    %{
      name: child.name,
      birth_date: to_string(child.birth_date),
      current_size: last && last.clothing_size || "",
      last_measurement: last,
      history: measurements
    }
  end
end
```

- [ ] **Step 2: Commit**

```bash
git add lib/api/routers/agent.ex
git commit -m "feat: POST /agent/chat — SSE stream via gRPC AgentClient"
```

---

## Task 14 — GET /sse/notifications?token=

- [ ] **Step 1: Criar `lib/api/routers/sse.ex`**

```elixir
defmodule Api.Routers.Sse do
  use Plug.Router
  import Plug.Conn

  plug :match
  plug :dispatch

  get "/notifications" do
    token = conn.query_params["token"]

    with token when not is_nil(token) <- token,
         {:ok, claims} <- Api.Auth.verify_token(token) do
      user_id = claims["user_id"]
      key = {:sse, user_id}

      # Registra o processo com chave única por usuário
      Registry.register(Api.SseRegistry, key, nil)

      conn =
        conn
        |> put_resp_header("content-type", "text/event-stream")
        |> put_resp_header("cache-control", "no-cache")
        |> put_resp_header("connection", "keep-alive")
        |> put_resp_header("x-accel-buffering", "no")
        |> send_chunked(200)

      sse_loop(conn, user_id)
    else
      nil ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(401, Jason.encode!(%{error: "token is required"}))

      {:error, _reason} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(401, Jason.encode!(%{error: "invalid or expired token"}))
    end
  end

  match _ do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(404, Jason.encode!(%{error: "not found"}))
  end

  defp sse_loop(conn, user_id) do
    receive do
      {:push, notification} ->
        data = Jason.encode!(%{
          id: notification.id,
          type: notification.type,
          title: notification.title,
          body: notification.body,
          metadata: notification.metadata,
          created_at: notification.created_at
        })

        case chunk(conn, "data: #{data}\n\n") do
          {:ok, conn} -> sse_loop(conn, user_id)
          {:error, _} -> conn
        end

      :close ->
        conn

    after
      # heartbeat a cada 30s para manter a conexão viva
      30_000 ->
        case chunk(conn, ": heartbeat\n\n") do
          {:ok, conn} -> sse_loop(conn, user_id)
          {:error, _} -> conn
        end
    end
  end
end
```

- [ ] **Step 2: Commit**

```bash
git add lib/api/routers/sse.ex
git commit -m "feat: GET /sse/notifications — SSE push via Registry, JWT por query param"
```

---

## Task 15 — Internal routes

- [ ] **Step 1: Criar `lib/api/routers/internal.ex`**

```elixir
defmodule Api.Routers.Internal do
  use Plug.Router

  plug Api.Plugs.InternalKey
  plug :match
  plug :dispatch

  # GET /internal/items?size=&category=&gender=
  get "/items" do
    params = conn.query_params
    {items, _total} = Api.Items.list_catalog(params)

    conn
    |> put_resp_content_type("application/json")
    |> send_resp(200, Jason.encode!(%{
      items: Enum.map(items, &item_dto/1)
    }))
  end

  # POST /internal/notifications
  post "/notifications" do
    %{body_params: params} = conn
    user_id = params["user_id"]
    type = params["type"]
    title = params["title"]
    body = params["body"]
    metadata = params["metadata"]

    if is_nil(user_id) or is_nil(type) or is_nil(title) or is_nil(body) do
      conn
      |> put_resp_content_type("application/json")
      |> send_resp(400, Jason.encode!(%{error: "user_id, type, title and body are required"}))
    else
      attrs = %{"type" => type, "title" => title, "body" => body, "metadata" => metadata}

      case Api.Notifications.create_and_push(user_id, attrs) do
        {:ok, notification} ->
          conn
          |> put_resp_content_type("application/json")
          |> send_resp(201, Jason.encode!(%{notification: notification_dto(notification)}))

        {:error, reason} ->
          conn
          |> put_resp_content_type("application/json")
          |> send_resp(422, Jason.encode!(%{error: inspect(reason)}))
      end
    end
  end

  match _ do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(404, Jason.encode!(%{error: "not found"}))
  end

  defp item_dto(item) do
    %{
      id: item.id,
      title: item.title,
      category: item.category,
      gender: item.gender,
      clothing_size: item.clothing_size,
      condition: item.condition,
      price_cents: item.price_cents,
      status: item.status,
      photos: Enum.map(item.photos, &%{id: &1.id, url: &1.url, position: &1.position})
    }
  end

  defp notification_dto(n) do
    %{
      id: n.id,
      user_id: n.user_id,
      type: n.type,
      title: n.title,
      body: n.body,
      metadata: n.metadata,
      created_at: n.created_at
    }
  end
end
```

- [ ] **Step 2: Commit**

```bash
git add lib/api/routers/internal.ex
git commit -m "feat: Internal routes — GET /internal/items, POST /internal/notifications com InternalKey"
```

---

## Task 16 — Oban worker

- [ ] **Step 1: Criar `lib/api/workers/growth_check_worker.ex`**

```elixir
defmodule Api.Workers.GrowthCheckWorker do
  @moduledoc """
  Worker Oban agendado diariamente.
  Itera todas as crianças com medições e solicita previsão de crescimento ao agente gRPC.
  Se days_until < 60, cria e envia notificação ao usuário.
  """

  use Oban.Worker, queue: :growth, max_attempts: 3

  import Ecto.Query
  alias Api.Repo
  alias Api.Children.{Child, Measurement}

  @days_threshold 60

  @impl Oban.Worker
  def perform(%Oban.Job{}) do
    children_with_measurements = load_children_with_measurements()

    Enum.each(children_with_measurements, fn {child, measurements} ->
      process_child(child, measurements)
    end)

    :ok
  end

  defp load_children_with_measurements do
    children =
      Child
      |> preload([:user, :measurements])
      |> Repo.all()

    Enum.filter(children, fn child ->
      length(child.measurements) > 0
    end)
    |> Enum.map(fn child ->
      measurements = Enum.sort_by(child.measurements, & &1.recorded_at, {:desc, DateTime})
      {child, measurements}
    end)
  end

  defp process_child(child, measurements) do
    request = %{
      user_id: child.user_id,
      child_id: child.id,
      birth_weight: child.birth_weight_g,
      birth_height: child.birth_height_cm,
      measurements: measurements
    }

    case Api.AgentClient.predict_growth(request) do
      {:ok, %{days_until: days_until, next_size: next_size}} when days_until < @days_threshold ->
        notify_user(child, next_size, days_until)

      {:ok, _prediction} ->
        :ok

      {:error, reason} ->
        require Logger
        Logger.warning("GrowthCheckWorker: predict_growth failed for child #{child.id}: #{inspect(reason)}")
    end
  end

  defp notify_user(child, next_size, days_until) do
    attrs = %{
      "type" => "growth_prediction",
      "title" => "#{child.name} vai precisar de tamanho #{next_size} em breve!",
      "body" => "Em aproximadamente #{days_until} dias, #{child.name} vai precisar de roupas tamanho #{next_size}.",
      "metadata" => %{
        "child_id" => child.id,
        "next_size" => next_size,
        "days_until" => days_until
      }
    }

    Api.Notifications.create_and_push(child.user_id, attrs)
  end
end
```

- [ ] **Step 2: Configurar schedule no `config/config.exs`**

Adicionar ao `config/config.exs`:

```elixir
config :api, Oban,
  repo: Api.Repo,
  plugins: [
    Oban.Plugins.Pruner,
    {Oban.Plugins.Cron,
     crontab: [
       {"0 6 * * *", Api.Workers.GrowthCheckWorker}
     ]}
  ],
  queues: [default: 10, growth: 5]
```

> O cron `"0 6 * * *"` executa todo dia às 06:00 UTC.

- [ ] **Step 3: Commit**

```bash
git add lib/api/workers/ config/config.exs
git commit -m "feat: GrowthCheckWorker — Oban diário, gRPC predict_growth, notificações proativas"
```

---

## Task 17 — Smoke test

- [ ] **Step 1: Criar `test/api/smoke_test.exs`**

```elixir
defmodule Api.SmokeTest do
  use Api.ConnCase

  @moduledoc """
  Testes de integração end-to-end cobrindo os fluxos principais da API.
  Rodam contra o banco real de test (sandbox).
  """

  setup do
    user = insert(:user)
    {:ok, token} = Api.Auth.issue_token(user.id)
    {:ok, user: user, token: token}
  end

  test "1. usuário criado via factory é válido", %{user: user} do
    assert user.id != nil
    assert user.email =~ "@"
    assert user.google_id != nil
  end

  test "2. POST /children retorna 201", %{token: token} do
    conn =
      conn(:post, "/children", Jason.encode!(%{
        name: "Sofia",
        birth_date: "2023-03-10",
        birth_weight_g: 3200,
        birth_height_cm: 50
      }))
      |> put_req_header("content-type", "application/json")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 201
    body = Jason.decode!(response.resp_body)
    assert body["child"]["name"] == "Sofia"
  end

  test "3. POST /items retorna 201 (sem fotos)", %{token: token} do
    conn =
      conn(:post, "/items", Jason.encode!(%{
        title: "Body manga curta tamanho M",
        category: "body",
        gender: "unisex",
        clothing_size: "M",
        condition: "like_new",
        price_cents: 3500
      }))
      |> put_req_header("content-type", "application/json")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 201
    body = Jason.decode!(response.resp_body)
    assert body["item"]["title"] == "Body manga curta tamanho M"
  end

  test "4. GET /catalog retorna 200 com items", %{token: token} do
    insert(:item, status: :active, clothing_size: "M")
    insert(:item, status: :active, clothing_size: "P")

    conn =
      conn(:get, "/catalog")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 200
    body = Jason.decode!(response.resp_body)
    assert body["total"] >= 2
    assert is_list(body["items"])
  end

  test "5. GET /api/feature-flags retorna 200 com payment_enabled", %{} do
    conn = conn(:get, "/api/feature-flags")
    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 200
    body = Jason.decode!(response.resp_body)
    assert Map.has_key?(body["flags"], "payment_enabled")
    assert body["flags"]["payment_enabled"] == false
  end

  test "6. GET /children retorna 200 com lista vazia para usuário novo", %{token: token} do
    conn =
      conn(:get, "/children")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 200
    body = Jason.decode!(response.resp_body)
    assert body["children"] == []
  end

  test "7. GET /notifications retorna 200", %{token: token} do
    conn =
      conn(:get, "/notifications")
      |> put_req_header("authorization", "Bearer #{token}")

    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 200
    body = Jason.decode!(response.resp_body)
    assert is_list(body["notifications"])
  end

  test "8. requisição sem JWT retorna 401", %{} do
    conn = conn(:get, "/catalog")
    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 401
  end

  test "9. rota interna sem x-internal-key retorna 403", %{} do
    conn = conn(:get, "/internal/items")
    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 403
  end

  test "10. rota interna com x-internal-key válida retorna 200", %{} do
    conn =
      conn(:get, "/internal/items")
      |> put_req_header("x-internal-key", Application.get_env(:api, :internal_api_key, "dev-internal-key"))

    response = Api.Router.call(conn, Api.Router.init([]))
    assert response.status == 200
  end
end
```

- [ ] **Step 2: Rodar todos os testes**

```bash
cd apps/api
mix test
```

Saída esperada: todos os testes passando. Se algum falhar, use:

```bash
mix test --trace 2>&1 | head -60
```

- [ ] **Step 3: Rodar smoke test individualmente para confirmar**

```bash
cd apps/api
mix test test/api/smoke_test.exs --trace
```

- [ ] **Step 4: Commit final**

```bash
git add test/api/smoke_test.exs
git commit -m "test: smoke test — 10 cenários cobrindo os fluxos principais da API"
```

---

## Comandos de referência

```bash
# Setup inicial
cd apps/api
mix deps.get
mix ecto.create
mix ecto.migrate

# Testes por módulo
mix test test/api/auth_test.exs
mix test test/api/items_test.exs
mix test test/api/children_test.exs
mix test test/api/notifications_test.exs
mix test test/api/feature_flags_test.exs
mix test test/api/catalog_test.exs
mix test test/api/smoke_test.exs

# Todos os testes
mix test

# Servidor local
mix run --no-halt

# Verificar health
curl http://localhost:4000/health
```

---

## Checklist de Cobertura

- [ ] Task 1 — ExUnit setup + factories (User, Child, Measurement, Item, Photo, Notification)
- [ ] Task 2 — Migrations (7 tabelas, todos os ENUMs, CHECK constraints, índices)
- [ ] Task 3 — Schemas Ecto (7 módulos, relacionamentos, changesets)
- [ ] Task 4 — Auth: Google JWKS cache + JWT interno HS256
- [ ] Task 5 — Plugs: Auth (Bearer) + InternalKey (header)
- [ ] Task 6 — POST /auth/google
- [ ] Task 7 — GET /api/feature-flags
- [ ] Task 8 — Items CRUD: POST + GET + DELETE /items, upload S3
- [ ] Task 9 — GET /catalog com filtros e paginação
- [ ] Task 10 — Children: POST + GET /children, POST /children/:id/measurements
- [ ] Task 11 — Notifications: GET + PATCH read, push via Registry
- [ ] Task 12 — gRPC client: chat (stream) + predict_growth (unary)
- [ ] Task 13 — POST /agent/chat → SSE
- [ ] Task 14 — GET /sse/notifications?token= com Registry + heartbeat
- [ ] Task 15 — Internal routes com InternalKey middleware
- [ ] Task 16 — Oban GrowthCheckWorker (cron diário)
- [ ] Task 17 — Smoke test (10 cenários)
