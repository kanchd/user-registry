require "rails_helper"

RSpec.describe AccessToken do
  let(:account) { Account.create!(email: "ada@example.com", password: "correct-horse") }
  let(:token) { described_class.issue(account) }
  let(:signing_key) { Rails.application.key_generator.generate_key("access_token", 64) }
  let(:claims) do
    {
      iss: described_class::ISSUER,
      aud: described_class::AUDIENCE,
      sub: account.id.to_s,
      exp: 1.hour.from_now.to_i
    }
  end

  def sign(claims, key: signing_key, algorithm: "HS256")
    JWT.encode(claims, key, algorithm)
  end

  it "identifies the account it was issued to" do
    expect(described_class.account_id(token)).to eq(account.id.to_s)
  end

  it "carries no personal data or role" do
    payload, = JWT.decode(token, nil, false)

    expect(payload.keys).to contain_exactly("iss", "aud", "sub", "iat", "exp")
  end

  it "expires after its lifetime" do
    token

    travel described_class::LIFETIME - 1.second do
      expect { described_class.account_id(token) }.not_to raise_error
    end

    travel described_class::LIFETIME + 1.second do
      expect { described_class.account_id(token) }.to raise_error(described_class::Invalid)
    end
  end

  it "accepts the hand-built claims the rejection cases below start from" do
    expect(described_class.account_id(sign(claims))).to eq(account.id.to_s)
  end

  {
    "a missing token" => -> { nil },
    "a malformed token" => -> { "not-a-jwt" },
    "a token signed with another key" => -> { sign(claims, key: "x" * 64) },
    "an unsigned token" => -> { sign(claims, key: nil, algorithm: "none") },
    "a token signed with another algorithm" => -> { sign(claims, algorithm: "HS512") },
    "a token from another issuer" => -> { sign(claims.merge(iss: "someone-else")) },
    "a token for another audience" => -> { sign(claims.merge(aud: "another-api")) },
    "a token that never expires" => -> { sign(claims.except(:exp)) },
    "a token without a subject" => -> { sign(claims.except(:sub)) }
  }.each do |description, build_token|
    it "rejects #{description}" do
      expect { described_class.account_id(instance_exec(&build_token)) }.to raise_error(described_class::Invalid)
    end
  end

  it "rejects a token whose payload was changed" do
    header, _, signature = token.split(".")
    payload = Base64.urlsafe_encode64(claims.merge(sub: "999").to_json, padding: false)

    expect { described_class.account_id([ header, payload, signature ].join(".")) }
      .to raise_error(described_class::Invalid)
  end
end
